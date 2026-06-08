-- ─────────────────────────────────────────────────────────────────────────
-- PHASE 1 — Public Storage bucket for product images (stop the base64 leak).
--
-- Product images used to be stored as base64 `data:` strings inside Postgres
-- text columns, which inflated every row and got re-sent on every read — the
-- main driver of our egress overage. From now on the admin uploads bytes to
-- this bucket and we persist only the lightweight public URL.
--
-- Safe + idempotent. Run once in the Supabase SQL editor (it needs the
-- elevated privileges the SQL editor runs with — it touches storage.*).
--
-- ── A NOTE ON THE POLICIES BELOW ──────────────────────────────────────────
-- This app does NOT use Supabase Auth. The admin "login" is a client-side
-- check and ALL reads/writes go through the public **anon** key (see how
-- `products`, `orders`, `leads`, `product_views` are written). For uploads to
-- work from the admin with that architecture, the write policies must allow
-- the anon role. That matches the app's existing (permissive) posture.
--
-- If/when you migrate to real Supabase Auth, tighten the three write policies
-- to `to authenticated` — the commented block at the bottom is ready to paste.
-- ─────────────────────────────────────────────────────────────────────────

-- 1. The bucket. Public = objects are world-readable by URL (served via CDN).
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = excluded.public;

-- 2. Policies on storage.objects, scoped to this bucket.

-- Public read (the storefront + admin <img> tags fetch by public URL).
drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Write access. anon today (no Supabase Auth); see note above to tighten later.
drop policy if exists "product_images_insert" on storage.objects;
create policy "product_images_insert"
  on storage.objects for insert
  with check (bucket_id = 'product-images');

drop policy if exists "product_images_update" on storage.objects;
create policy "product_images_update"
  on storage.objects for update
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "product_images_delete" on storage.objects;
create policy "product_images_delete"
  on storage.objects for delete
  using (bucket_id = 'product-images');

-- ── PRODUCTS TABLE ────────────────────────────────────────────────────────
-- No schema change is required to "store only the URL": `image` is already a
-- text column and `images` a text[] — a short URL simply replaces the long
-- base64 string. The columns are declared idempotently here only to guarantee
-- a fresh project (Phase 2) has them with the right types.
alter table if exists products add column if not exists image  text;
alter table if exists products add column if not exists images text[];

-- ── Tighter, auth-only write policies (paste AFTER migrating to Supabase Auth)
-- drop policy if exists "product_images_insert" on storage.objects;
-- create policy "product_images_insert" on storage.objects for insert
--   to authenticated with check (bucket_id = 'product-images');
-- drop policy if exists "product_images_update" on storage.objects;
-- create policy "product_images_update" on storage.objects for update
--   to authenticated using (bucket_id = 'product-images')
--   with check (bucket_id = 'product-images');
-- drop policy if exists "product_images_delete" on storage.objects;
-- create policy "product_images_delete" on storage.objects for delete
--   to authenticated using (bucket_id = 'product-images');
