-- ─────────────────────────────────────────────────────────────────────────
-- PHASE 2 — Server-side orders search + pagination.
--
-- search_orders(...) applies every filter (date window, status, free-text
-- search, product, country-cities) on the database and returns ONE page of
-- rows plus the total matching count (window aggregate), so the client never
-- loads all orders. Indexed by orders_created_at_idx / orders_status_*_idx
-- (migration 0007).
--
-- get_order_status_counts(...) returns the per-status counts for the SAME
-- filter scope (minus status) so the status pills stay accurate without
-- transferring rows.
--
-- SECURITY DEFINER + grant for the anon-key admin. Safe + idempotent.
-- ─────────────────────────────────────────────────────────────────────────

create or replace function public.search_orders(
  p_status  text        default null,   -- null/'' = all statuses
  p_start   timestamptz default null,   -- inclusive lower bound
  p_end     timestamptz default null,   -- exclusive upper bound
  p_search  text        default null,   -- name / phone / id / market contains
  p_product text        default null,   -- base product name contained in items
  p_markets text[]      default null,   -- lowercased city list (country filter)
  p_limit   int         default 20,
  p_offset  int         default 0
)
returns table (
  id             text,
  status         text,
  payment_status text,
  customer_name  text,
  customer_phone text,
  customer_email text,
  market         text,
  total          numeric,
  items          jsonb,
  created_at     timestamptz,
  total_count    bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with filtered as (
    select o.*
    from orders o
    where (p_status  is null or p_status  = '' or o.status = p_status)
      and (p_start   is null or o.created_at >= p_start)
      and (p_end     is null or o.created_at <  p_end)
      and (p_search  is null or p_search = ''
           or o.customer_name  ilike '%' || p_search || '%'
           or o.customer_phone ilike '%' || p_search || '%'
           or o.id             ilike '%' || p_search || '%'
           or o.market         ilike '%' || p_search || '%')
      and (p_product is null or p_product = ''
           or lower(o.items::text) like '%' || lower(p_product) || '%')
      and (p_markets is null or lower(o.market) = any(p_markets))
  )
  select
    f.id, f.status, f.payment_status, f.customer_name, f.customer_phone,
    f.customer_email, f.market, f.total, f.items, f.created_at,
    count(*) over() as total_count
  from filtered f
  order by f.created_at desc
  limit  greatest(p_limit, 1)
  offset greatest(p_offset, 0);
$$;

grant execute on function public.search_orders(text, timestamptz, timestamptz, text, text, text[], int, int)
  to anon, authenticated;


create or replace function public.get_order_status_counts(
  p_start   timestamptz default null,
  p_end     timestamptz default null,
  p_search  text        default null,
  p_product text        default null,
  p_markets text[]      default null
)
returns json
language sql
stable
security definer
set search_path = public
as $$
  with filtered as (
    select o.status
    from orders o
    where (p_start   is null or o.created_at >= p_start)
      and (p_end     is null or o.created_at <  p_end)
      and (p_search  is null or p_search = ''
           or o.customer_name  ilike '%' || p_search || '%'
           or o.customer_phone ilike '%' || p_search || '%'
           or o.id             ilike '%' || p_search || '%'
           or o.market         ilike '%' || p_search || '%')
      and (p_product is null or p_product = ''
           or lower(o.items::text) like '%' || lower(p_product) || '%')
      and (p_markets is null or lower(o.market) = any(p_markets))
  )
  select coalesce(json_object_agg(status, c), '{}'::json)
  from (select status, count(*) as c from filtered group by status) s;
$$;

grant execute on function public.get_order_status_counts(timestamptz, timestamptz, text, text, text[])
  to anon, authenticated;
