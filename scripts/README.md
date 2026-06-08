# Data migration — move to a fresh Supabase project

Automated export → seed of `products`, `orders`, and `product_views`, with
foreign-key order preserved (parents before children). No manual entry.

## 0. Prerequisites

`npm install` once, then put the keys in `.env` (already gitignored). Get the
**service_role** keys from each project: Supabase Dashboard → Project Settings →
API → `service_role` secret. These bypass RLS — keep them out of git and the browser.

```bash
# Source = your current (over-quota) project
SUPABASE_URL=https://OLD-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=OLD-service-role-key
# Destination = the new, fresh project
DEST_SUPABASE_URL=https://NEW-ref.supabase.co
DEST_SUPABASE_SERVICE_ROLE_KEY=NEW-service-role-key
```

## 1. Export the current data

```bash
npm run db:export            # writes ./data-export.json
```

Output is a single JSON bundle with row counts and the three tables.

## 2. Prepare the fresh project schema

In the **new** project's SQL editor, run every file in `db/migrations/` in
order (`0002` → `0009`). This creates the tables, columns, the `product-images`
storage bucket + policies, the engagement/dashboard/orders-search functions,
and the orders indexes. The import only moves data — it does not create schema.

## 3. Seed the fresh project

```bash
npm run db:import            # reads ./data-export.json into the destination
```

Upserts are idempotent (safe to re-run) and chunked. Products are written
first, then orders and product_views, so referential order holds. The script
also warns if any `product_view` points at a missing product.

> **Note on FK integrity:** in this schema `product_views.product_id` and the
> product names inside `orders.items` are plain columns, not enforced foreign
> keys. The export/import keeps the `products.id` values byte-identical, so the
> links stay intact; the integrity check in the import script flags any orphans.

## 4. Flip the app over

Point the deployment at the new project — update `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` (Vercel → Project → Settings → Environment Variables)
and redeploy.

---

## Alternative: pure-SQL export (no Node)

Run in the source project's SQL editor and download each result as JSON:

```sql
select coalesce(jsonb_agg(p), '[]'::jsonb) from products p;
select coalesce(jsonb_agg(o), '[]'::jsonb) from orders o;
select coalesce(jsonb_agg(v), '[]'::jsonb) from product_views v;
```

Re-importing then has to be done manually, table by table — the Node script is
the recommended, error-proof path.
