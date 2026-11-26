-- Provider-neutral billing tables for the Paddle Billing integration
-- (src/lib/server/billing). Replaces the Whop-specific tables, which
-- 20261126130100_drop_whop_billing.sql removes separately.
--
-- Run order at the cutover:
--   1. In the Whop dashboard, cancel every active membership at period end.
--   2. Apply this migration (the last statement marks those members as
--      ending, so the app stops promising a renewal Whop won't make).
--   3. Deploy.

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

-- The billing provider's customer id (Paddle: ctm_...), for the customer
-- portal ("Manage billing") and for tying renewals back to the account.
alter table public.profiles add column billing_customer_id text;

-- When the subscription state on this row was last changed at the provider.
-- Providers don't promise webhook order; an event older than this is dropped
-- (see applySubscription in src/lib/server/billing/sync.ts).
alter table public.profiles add column subscription_synced_at timestamptz;

create index profiles_billing_customer_id_idx on public.profiles (billing_customer_id) where billing_customer_id is not null;
create index if not exists profiles_subscription_id_idx on public.profiles (subscription_id) where subscription_id is not null;

comment on column public.profiles.billing_customer_id is
  'Billing provider customer id (Paddle ctm_...). Set by the billing webhook.';
comment on column public.profiles.subscription_synced_at is
  'Provider-side updated_at of the subscription state last written here; older webhook events are ignored.';

-- ---------------------------------------------------------------------------
-- billing_webhook_events: raw delivery log + dedupe
-- ---------------------------------------------------------------------------

create table public.billing_webhook_events (
  id text primary key, -- the provider's event id (Paddle: evt_...)
  provider text not null,
  type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  payload_redacted_at timestamptz,
  created_at timestamptz not null default now()
);

create index billing_webhook_events_unredacted_idx
  on public.billing_webhook_events (created_at)
  where payload_redacted_at is null;

comment on table public.billing_webhook_events is
  'Every verified billing webhook, keyed by the provider event id so a '
  'redelivery is recognised. processed_at is set once handling succeeds. '
  'Payloads are scrubbed after 400 days by /api/cron/redact-webhook-payloads.';

-- ---------------------------------------------------------------------------
-- billing_transactions: normalized money ledger
-- ---------------------------------------------------------------------------

create table public.billing_transactions (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  kind text not null check (kind in ('payment', 'refund', 'failed')),
  -- The provider object this row is about: the transaction for a payment or
  -- failed charge, the adjustment for a refund. Unique per kind, which is
  -- what stops a redelivered webhook granting (or clawing) credits twice.
  object_id text not null,
  -- The payment a refund belongs to (same as object_id for payments).
  transaction_id text,
  user_id uuid references public.profiles (id) on delete set null,
  subscription_id text,
  customer_id text,
  plan text check (plan in ('core', 'pro', 'scale')),
  period text check (period in ('monthly', 'yearly')),
  pack text,
  item_label text,
  reason text not null default 'other' check (reason in ('new_subscription', 'renewal', 'credit_pack', 'other')),
  -- What the customer paid, tax included (negative for a refund).
  amount numeric(12, 2) not null default 0,
  -- After the provider's fee and tax, when known.
  net numeric(12, 2),
  fee numeric(12, 2),
  currency text not null default 'USD',
  -- Credits granted (positive) or clawed back (negative) by this row.
  credits integer not null default 0,
  failure_reason text,
  attempts integer,
  occurred_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (provider, kind, object_id)
);

create index billing_transactions_occurred_idx on public.billing_transactions (occurred_at desc);
create index billing_transactions_user_idx on public.billing_transactions (user_id) where user_id is not null;
create index billing_transactions_subscription_idx on public.billing_transactions (subscription_id) where subscription_id is not null;

comment on table public.billing_transactions is
  'Payments, refunds and failed charges from the billing provider, normalized '
  'by the webhook. The admin revenue pages read only this, never raw payloads.';

-- Service role only: no policies, and no table grants to the API roles.
alter table public.billing_webhook_events enable row level security;
alter table public.billing_transactions enable row level security;
revoke all on public.billing_webhook_events from anon, authenticated;
revoke all on public.billing_transactions from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Admin > API costs
-- ---------------------------------------------------------------------------

insert into public.api_providers (id, name, category, env_var, website_url, notes, sort_order)
values ('paddle', 'Paddle', 'Billing', 'PADDLE_API_KEY', 'https://paddle.com', 'Payments & subscriptions (merchant of record)', 8)
on conflict (id) do nothing;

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
