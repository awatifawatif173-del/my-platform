-- ─────────────────────────────────────────────────────────────────────────
-- Multi-seller workspace — adds an `owner` column to products & orders.
--
-- `owner` is the admin LOGIN account that owns the row (one of ismail/simo/
-- younes). It is distinct from the existing `seller` column on products
-- (which routes the order to the right Codinafrica fulfillment account).
-- The Dashboard, Customers list, Apps, Storefront editor stay shared — only
-- product lists and order lists are scoped by `owner`.
--
-- Safe + idempotent. Defaults existing rows to 'ismail' so nothing disappears.
-- ─────────────────────────────────────────────────────────────────────────

alter table products add column if not exists owner text default 'ismail';
alter table orders   add column if not exists owner text default 'ismail';

create index if not exists products_owner_idx on products (owner);
create index if not exists orders_owner_created_at_idx on orders (owner, created_at desc);
