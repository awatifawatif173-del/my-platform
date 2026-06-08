-- ─────────────────────────────────────────────────────────────────────────
-- PHASE 3 (perf) — B-tree indexes for the high-frequency orders access paths.
--
-- The admin Orders page filters/sorts almost exclusively by created_at and
-- status, and the dashboard aggregates by created_at. These indexes turn those
-- from sequential scans into index scans, which is what keeps server-side
-- pagination and the metrics RPC sub-second as the table grows.
--
-- Safe + idempotent. Run once in the Supabase SQL editor.
-- ─────────────────────────────────────────────────────────────────────────

-- Default sort + every date-range filter (Today/Yesterday/…): newest first.
create index if not exists orders_created_at_idx on orders (created_at desc);

-- Status pills + status filter.
create index if not exists orders_status_idx on orders (status);

-- Composite for "status within a date window, newest first" — the common
-- combined filter. Postgres can also use it for status-only lookups.
create index if not exists orders_status_created_at_idx on orders (status, created_at desc);

-- Phone search (the most-used search field) and exact-customer lookups.
create index if not exists orders_customer_phone_idx on orders (customer_phone);
