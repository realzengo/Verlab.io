-- Cutover-only part of supabase/migrations/20261126130000_paddle_billing.sql.
-- Run ONLY after cancelling every Whop membership at period end, right before deploying paddle-billing.
-- Idempotent backfill (on conflict do nothing) + marks mem_ subscribers 'canceling'.

-- ---------------------------------------------------------------------------
-- Whop-era history
-- ---------------------------------------------------------------------------

-- Copies Whop payments and refunds into the ledger as provider = 'whop', so
-- the admin keeps showing who has paid and what came in, and the Whop tables
-- can be dropped later without losing that history. Nothing writes
-- provider = 'whop' rows after this. Plan ids are the ones the Whop checkout
-- sold (live and retired), as pinned in the old src/lib/config/whop.ts.
with whop_plans (plan_id, plan, period, pack) as (
  values
    ('plan_OaFOlspjbyFPD', 'core', 'monthly', null),
    ('plan_G66hfOV3PuQwF', 'core', 'monthly', null),
    ('plan_IFbGdPWeGYqeg', 'core', 'monthly', null),
    ('plan_AXb5d4QsVacag', 'core', 'yearly', null),
    ('plan_1vxYRB4J3TfjE', 'core', 'yearly', null),
    ('plan_FDHiLVEg2BtsU', 'core', 'yearly', null),
    ('plan_rZLm1VGnjAD6P', 'pro', 'monthly', null),
    ('plan_wJXyS715t0The', 'pro', 'yearly', null),
    ('plan_TAc6zIzAOVINJ', 'scale', 'monthly', null),
    ('plan_thkuopUXif7ND', 'scale', 'yearly', null),
    ('plan_AIlDuDh9gwDZY', null, null, '500'),
    ('plan_9hvnT8WQbBGVq', null, null, '1000'),
    ('plan_xt3zCMTs1jPx9', null, null, '3000'),
    ('plan_CrM6jYEF5hKIA', null, null, '10000')
),
-- The webhook and the old sync cron could both log the same payment.
payments as (
  select distinct on (e.payload -> 'data' ->> 'id')
    e.payload -> 'data' as data,
    e.created_at
  from public.whop_webhook_events e
  where e.type = 'payment.succeeded'
    and e.payload -> 'data' ->> 'id' is not null
  order by e.payload -> 'data' ->> 'id', e.created_at
)
insert into public.billing_transactions
  (provider, kind, object_id, transaction_id, user_id, subscription_id, plan, period, pack, item_label, reason, amount, currency, credits, occurred_at)
select
  'whop',
  'payment',
  p.data ->> 'id',
  p.data ->> 'id',
  pr.id,
  p.data -> 'membership' ->> 'id',
  wp.plan,
  wp.period,
  wp.pack,
  p.data -> 'product' ->> 'title',
  case p.data ->> 'billing_reason'
    when 'subscription_create' then 'new_subscription'
    when 'subscription_cycle' then 'renewal'
    when 'subscription' then 'renewal'
    when 'one_time' then 'credit_pack'
    else 'other'
  end,
  coalesce((p.data ->> 'usd_total')::numeric, (p.data ->> 'total')::numeric, (p.data ->> 'settlement_amount')::numeric, 0),
  case when p.data ->> 'usd_total' is not null then 'USD' else upper(coalesce(p.data ->> 'currency', 'usd')) end,
  coalesce(wpp.credits_granted, 0),
  p.created_at
from payments p
left join whop_plans wp on wp.plan_id = p.data -> 'plan' ->> 'id'
left join public.whop_processed_payments wpp on wpp.payment_id = p.data ->> 'id'
left join public.profiles pr on pr.id::text = coalesce(wpp.user_id::text, p.data -> 'metadata' ->> 'user_id')
on conflict (provider, kind, object_id) do nothing;

with refunds as (
  select distinct on (e.payload -> 'data' ->> 'id')
    e.payload -> 'data' as data,
    e.created_at
  from public.whop_webhook_events e
  where e.type = 'refund.created'
    and e.payload -> 'data' ->> 'id' is not null
  order by e.payload -> 'data' ->> 'id', e.created_at
)
insert into public.billing_transactions
  (provider, kind, object_id, transaction_id, user_id, subscription_id, plan, period, pack, item_label, reason, amount, currency, credits, occurred_at)
select
  'whop',
  'refund',
  r.data ->> 'id',
  r.data -> 'payment' ->> 'id',
  bt.user_id,
  bt.subscription_id,
  bt.plan,
  bt.period,
  bt.pack,
  bt.item_label,
  coalesce(bt.reason, 'other'),
  -abs(coalesce((r.data ->> 'amount')::numeric, 0)),
  upper(coalesce(r.data ->> 'currency', 'usd')),
  -coalesce(wpr.credits_clawed, 0),
  r.created_at
from refunds r
left join public.billing_transactions bt
  on bt.provider = 'whop' and bt.kind = 'payment' and bt.object_id = r.data -> 'payment' ->> 'id'
left join public.whop_processed_refunds wpr on wpr.refund_id = r.data ->> 'id'
on conflict (provider, kind, object_id) do nothing;

-- ---------------------------------------------------------------------------
-- Whop members at the cutover
-- ---------------------------------------------------------------------------

-- Their memberships were cancelled at period end in Whop (step 1 above), so
-- they read as ending: "Access ends <date>", no renewal promise, no Cancel
-- button. Access still runs to subscription_current_period_end.
update public.profiles
set subscription_status = 'canceling'
where subscription_id like 'mem\_%' escape '\'
  and subscription_status in ('active', 'trialing', 'past_due');
