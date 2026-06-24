-- ─────────────────────────────────────────────────────────────────────────
-- Add a p_carrier filter to search_orders + get_order_status_counts so the
-- Orders page can narrow by fulfilling service (COD in Africa, ML Ship, …).
--
-- Each order item now persists its carrier slug (CheckoutSheet writes it on the
-- jsonb item). We match it precisely by scanning the items array, so a slug
-- that happens to be a substring of a product name never produces a false hit.
--
-- Passing NULL/'' bypasses the filter. Safe + idempotent (create or replace).
-- The client degrades gracefully when this migration hasn't been applied yet
-- (it retries the call without p_carrier).
-- ─────────────────────────────────────────────────────────────────────────

create or replace function public.search_orders(
  p_status  text        default null,
  p_start   timestamptz default null,
  p_end     timestamptz default null,
  p_search  text        default null,
  p_product text        default null,
  p_markets text[]      default null,
  p_owner   text        default null,
  p_carrier text        default null,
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
      and (p_owner   is null or o.owner = p_owner or (p_owner = 'ismail' and o.owner is null))
      and (p_carrier is null or p_carrier = ''
           or (jsonb_typeof(o.items) = 'array'
               and exists (
                 select 1 from jsonb_array_elements(o.items) e
                 where lower(e->>'carrier') = lower(p_carrier)
               )))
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

grant execute on function public.search_orders(text, timestamptz, timestamptz, text, text, text[], text, text, int, int)
  to anon, authenticated;


create or replace function public.get_order_status_counts(
  p_start   timestamptz default null,
  p_end     timestamptz default null,
  p_search  text        default null,
  p_product text        default null,
  p_markets text[]      default null,
  p_owner   text        default null,
  p_carrier text        default null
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
      and (p_owner   is null or o.owner = p_owner or (p_owner = 'ismail' and o.owner is null))
      and (p_carrier is null or p_carrier = ''
           or (jsonb_typeof(o.items) = 'array'
               and exists (
                 select 1 from jsonb_array_elements(o.items) e
                 where lower(e->>'carrier') = lower(p_carrier)
               )))
  )
  select coalesce(json_object_agg(status, c), '{}'::json)
  from (select status, count(*) as c from filtered group by status) s;
$$;

grant execute on function public.get_order_status_counts(timestamptz, timestamptz, text, text, text[], text, text)
  to anon, authenticated;
