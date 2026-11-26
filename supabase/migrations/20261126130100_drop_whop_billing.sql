-- Removes the Whop billing tables and columns. No code reads or writes them
-- since the move to the provider-neutral billing layer
-- (20261126130000_paddle_billing.sql).
--
-- Irreversible. The previous migration already copied Whop payments and
-- refunds into billing_transactions (provider = 'whop'), so the admin keeps
-- them; what's lost here is the raw webhook payloads, failed-charge rows and
-- the old dedupe tables. Whop's dashboard keeps its own records. Export
-- first if you want the raw data, then apply.

drop table if exists public.whop_webhook_events;
drop table if exists public.whop_processed_payments;
drop table if exists public.whop_processed_refunds;

alter table public.profiles drop column if exists whop_manage_url;

delete from public.api_providers where id = 'whop';
