-- ─────────────────────────────────────────────────────────────────────────
-- 0018 — Per-carrier Google-Sheet webhook URLs.
--
-- Each carrier gets its OWN sheet, so the store must route an order to the right
-- sheet by the product's carrier. This stores a JSON map { carrier_slug: url }
-- (+ an optional "default" key) on store_config. It holds NO secrets, so the
-- storefront can read it with the anon key (unlike apps_integrations).
-- Safe + idempotent.
-- ─────────────────────────────────────────────────────────────────────────
alter table store_config add column if not exists carrier_webhooks jsonb default '{}'::jsonb;
