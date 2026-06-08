-- ─────────────────────────────────────────────────────────────────────────
-- Accurate conversion tracking: one row per (product, unique browser visitor).
-- A visitor entering the same product page again is the SAME (product_id,
-- visitor_id) primary key, so it is counted once. `converted` flips to true
-- when that visitor places an order for the product.
--   conversion rate = converted rows / total rows  (per product, or globally)
-- Safe + idempotent. Run once in the Supabase SQL editor.
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists product_views (
  product_id text not null,
  visitor_id text not null,
  first_seen timestamptz not null default now(),
  converted  boolean     not null default false,
  device     text,
  primary key (product_id, visitor_id)
);

-- If the table already existed without `device`, add it.
alter table product_views add column if not exists device text;

create index if not exists product_views_product_idx    on product_views (product_id);
create index if not exists product_views_first_seen_idx  on product_views (first_seen);
create index if not exists product_views_converted_idx   on product_views (converted);
create index if not exists product_views_device_idx      on product_views (device);

-- The storefront writes with the anon key (like `sessions`, `orders`, `leads`).
-- Permissive policies — this table holds no PII, only a random visitor id.
alter table product_views enable row level security;

drop policy if exists "product_views_insert" on product_views;
create policy "product_views_insert" on product_views for insert with check (true);

drop policy if exists "product_views_update" on product_views;
create policy "product_views_update" on product_views for update using (true) with check (true);

drop policy if exists "product_views_select" on product_views;
create policy "product_views_select" on product_views for select using (true);
