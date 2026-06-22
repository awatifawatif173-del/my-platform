-- ─────────────────────────────────────────────────────────────────────────
-- 0017 — Per-product storefront chrome.
--
-- `hide_nav` lets a product page hide the top navigation bar (Accueil / Produits
-- / Histoire / Contact) so the page becomes a focused, ad-style landing — the
-- nav is replaced by rotating branded marketing phrases. Set in the product
-- editor's Settings tab. NULL/false = keep the normal nav. Safe + idempotent.
-- ─────────────────────────────────────────────────────────────────────────
alter table products add column if not exists hide_nav boolean default false;
