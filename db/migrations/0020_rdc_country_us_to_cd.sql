-- ─────────────────────────────────────────────────────────────────────────
-- RD Congo (DRC) currency + country-code fix.
--
-- DRC is dollarized: products are priced and collected in USD. Until now, to
-- make the storefront show "$" the only path was to tag the product country as
-- "US" (US → USD in src/lib/currency.ts). But the COD carriers reject "US" as a
-- destination — they expect the real ISO code "CD".
--
-- The app code now maps CD → USD directly, so a product tagged "CD" shows "$"
-- AND forwards the correct country code "CD" to the carrier. This migration
-- re-tags the existing DRC products that were faked as "US".
--
-- The product Market selector never offered "US" (it isn't in COUNTRIES), so
-- every products.country = 'US' row is a DRC product set manually via the hack —
-- safe to convert. Idempotent.
--
-- NOTE: order rows do NOT store a per-line country (the carrier country code is
-- resolved at order time from the product, not persisted), so there is nothing
-- to rewrite in orders.items. Past orders already pushed "US" to the carrier and
-- cannot be corrected retroactively there.
-- ─────────────────────────────────────────────────────────────────────────

update public.products
set country = 'CD'
where country = 'US';
