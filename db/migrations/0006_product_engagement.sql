-- ─────────────────────────────────────────────────────────────────────────
-- PHASE 3 — Per-product engagement for the admin Products list.
--
-- Returns, in ONE indexed aggregate query, for every product that has any
-- tracked activity:
--   unique_views = COUNT(DISTINCT visitor_id)                    (real reach)
--   sales        = COUNT(DISTINCT visitor_id) WHERE converted    (real sales)
--
-- Because product_views' primary key is (product_id, visitor_id), each row is
-- already one unique visitor, so this scans the small, fully-indexed table and
-- returns one row per product — no per-row N+1 round-trips, no table dump to
-- the client, no lag.
--
-- SECURITY DEFINER + explicit grant so the admin (which uses the anon key) can
-- call it. It exposes only aggregate counts — no visitor ids, no PII.
-- Safe + idempotent. Run once in the Supabase SQL editor.
-- ─────────────────────────────────────────────────────────────────────────

create or replace function public.get_product_engagement()
returns table (product_id text, unique_views bigint, sales bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    product_id,
    count(distinct visitor_id)                                   as unique_views,
    count(distinct visitor_id) filter (where converted)          as sales
  from product_views
  group by product_id
$$;

grant execute on function public.get_product_engagement() to anon, authenticated;
