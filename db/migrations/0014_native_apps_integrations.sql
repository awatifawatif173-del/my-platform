-- ─────────────────────────────────────────────────────────────────────────
-- 0014 — Native "Apps" integrations: server-to-server fulfillment credentials.
--
-- Replaces the Google-Sheets relay for fulfillment with a direct API sync.
-- Each row is a credential pair (API key + secret) for one external app
-- (e.g. COD in Africa) mapped to one seller_tag ('us', 'hamza', …) so each
-- seller's orders are pushed to that seller's own carrier account.
--
-- Secrets are read SERVER-SIDE by the /api/cod-sync serverless function using
-- the service-role key; they are never sent to the COD API from the browser.
-- Safe + idempotent. Run once in the Supabase SQL editor.
-- ─────────────────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";

create table if not exists public.apps_integrations (
  id          uuid primary key default gen_random_uuid(),
  app_slug    text not null,            -- e.g. 'cod_in_africa'
  seller_tag  text not null,            -- e.g. 'us', 'hamza'
  api_key     text not null,
  api_secret  text not null,
  is_active   boolean default true,
  created_at  timestamp with time zone default timezone('utc'::text, now()),
  unique (app_slug, seller_tag)
);

create index if not exists apps_integrations_lookup_idx
  on public.apps_integrations (app_slug, seller_tag, is_active);

-- RLS: consistent with the existing `integrations` table (admin uses the anon
-- key; the storefront never reads this table). The serverless sync uses the
-- service-role key which bypasses RLS entirely.
alter table public.apps_integrations enable row level security;

drop policy if exists "apps_integrations_all" on public.apps_integrations;
create policy "apps_integrations_all" on public.apps_integrations
  for all using (true) with check (true);
