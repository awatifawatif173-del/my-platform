-- ─────────────────────────────────────────────────────────────────────────
-- Per-product market/country (the order's COUNTRY CODE comes from this).
-- Safe + idempotent: new nullable column. Run once in the Supabase SQL editor.
-- (The product-save code also degrades gracefully if this hasn't been applied
--  yet — it strips the unknown column and retries, so saving never hard-fails.)
-- ─────────────────────────────────────────────────────────────────────────
ALTER TABLE products ADD COLUMN IF NOT EXISTS country text;
