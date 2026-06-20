-- ─────────────────────────────────────────────────────────────────────────
-- 0016 — Carrier sync audit log.
--
-- Every order push to a COD/shipping carrier (real or test) records one row:
-- which provider/seller, the order id, the outcome (sent/skipped/error), the
-- HTTP status the carrier returned, and an excerpt of its response. This is
-- what makes "my order didn't arrive" diagnosable from the admin UI instead of
-- silent. Written best-effort server-side; the sync still works if this table
-- is missing. Safe + idempotent.
-- ─────────────────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";

create table if not exists public.carrier_sync_logs (
  id          uuid primary key default gen_random_uuid(),
  order_id    text,
  provider    text,
  seller_tag  text,
  outcome     text,          -- 'sent' | 'skipped' | 'error'
  http_status integer,
  reason      text,          -- skip reason or error short text
  response    text,          -- carrier response excerpt (truncated)
  is_test     boolean default false,
  created_at  timestamptz default timezone('utc'::text, now())
);

create index if not exists carrier_sync_logs_created_idx on public.carrier_sync_logs (created_at desc);
create index if not exists carrier_sync_logs_provider_idx on public.carrier_sync_logs (provider, created_at desc);

alter table public.carrier_sync_logs enable row level security;
drop policy if exists "carrier_sync_logs_all" on public.carrier_sync_logs;
create policy "carrier_sync_logs_all" on public.carrier_sync_logs
  for all using (true) with check (true);
