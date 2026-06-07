-- ─────────────────────────────────────────────────────────────────────────
-- Per-product seller account (which Codinafrica account fulfils the order).
-- Safe + idempotent: new column defaulting to 'us', so existing rows backfill
-- to the primary account. Run once in the Supabase SQL editor.
-- (The product-save code also degrades gracefully if this hasn't been applied
--  yet — it strips the unknown column and retries, so saving never hard-fails.)
-- ─────────────────────────────────────────────────────────────────────────
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller text DEFAULT 'us';
