-- ─────────────────────────────────────────────────────────────────────────
-- Shipping integration (COD Network / "COD in Africa") — orders table additions
--
-- Safe to run anytime: every column is new + nullable, so existing code and
-- live orders are unaffected. Run once in the Supabase SQL editor.
-- (The order-save path is also written to degrade gracefully if this hasn't
--  been applied yet — no order is ever lost.)
-- ─────────────────────────────────────────────────────────────────────────

-- Full delivery address (the checkout already collects "Adresse & Ville";
-- today only the city is kept in `market`). Needed for the carrier's ADRESSE.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS address text;

-- Forwarding state, set by the serverless forwarder:
--   NULL / 'queued'  → not yet sent
--   'sent'           → accepted by COD Network
--   'failed'         → see shipping_error
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_status text;

-- The reference / tracking id COD Network returns for the created order.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_ref text;

-- Last error message (for debugging a failed forward, shown in admin).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_error text;

-- When the order was successfully forwarded.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_sent_at timestamptz;

-- Helps the admin "needs forwarding" view and any retry sweep.
CREATE INDEX IF NOT EXISTS orders_shipping_status_idx ON orders (shipping_status);
