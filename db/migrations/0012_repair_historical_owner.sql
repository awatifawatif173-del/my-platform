-- ─────────────────────────────────────────────────────────────────────────
-- Repair historical records for the multi-seller workspace.
--
-- Existing products/orders were created before the `owner` column existed, so
-- their owner is NULL. The default workspace is Ismail, so every legacy record
-- belongs to him. This backfills NULL → 'ismail' (and also normalizes empty
-- strings) so the per-seller filters return the right rows.
--
-- Idempotent: only touches rows that are still NULL/blank. Run AFTER 0010
-- (which adds the columns) and 0011 (which adds the owner-aware RPCs).
-- Safe to run multiple times.
-- ─────────────────────────────────────────────────────────────────────────

-- Make 'ismail' the column default for any future insert that omits it.
alter table products alter column owner set default 'ismail';
alter table orders   alter column owner set default 'ismail';

-- Backfill legacy rows.
update products set owner = 'ismail' where owner is null or btrim(owner) = '';
update orders   set owner = 'ismail' where owner is null or btrim(owner) = '';

-- Helpful indexes (no-op if already created by 0010).
create index if not exists products_owner_idx on products (owner);
create index if not exists orders_owner_created_at_idx on orders (owner, created_at desc);
