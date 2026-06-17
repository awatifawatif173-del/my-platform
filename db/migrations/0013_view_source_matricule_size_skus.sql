-- ─────────────────────────────────────────────────────────────────────────
-- 0013 — Three additive, safe, idempotent columns. Run once in the Supabase
-- SQL editor. The app degrades gracefully until this is applied (writes retry
-- without the new fields), so nothing breaks before/after.
--
-- 1) product_views.source — 'ad' | 'organic'
--    Separates REAL paid-ad traffic (fbclid/ttclid/gclid/utm clicks) from
--    organic Google-search visitors, so the dashboard conversion rate counts
--    only ad-driven views and stops looking artificially low.
--
-- 2) products.matricule — the internal product reference (e.g. "B17", "C02")
--    used across the Drive / Sheets / Excel. Typed by hand in the editor and
--    searchable from the Products page search bar.
--
-- 3) products.size_skus — JSON map { "L": "SKU-L", "XL": "SKU-XL", … }
--    Per-size SKU for multi-SKU products. When a shopper picks a size, the
--    order syncs to the Google Sheet with that size's own SKU.
-- ─────────────────────────────────────────────────────────────────────────

-- 1) Traffic source on views ------------------------------------------------
alter table product_views add column if not exists source text default 'organic';
create index if not exists product_views_source_idx on product_views (source);

-- 2) Product matricule (internal reference) ---------------------------------
alter table products add column if not exists matricule text;
-- Indexed for fast exact/prefix lookups from the Products search bar.
create index if not exists products_matricule_idx on products (matricule);

-- 3) Per-size SKU map -------------------------------------------------------
alter table products add column if not exists size_skus jsonb default '{}'::jsonb;
