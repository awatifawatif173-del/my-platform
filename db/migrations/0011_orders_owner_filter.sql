-- ─────────────────────────────────────────────────────────────────────────
-- Update search_orders + get_order_status_counts to accept p_owner.
--
-- The admin Orders page sends the active workspace's owner so each seller
-- (ismail/simo/younes) only sees their own orders. Passing NULL bypasses the
-- filter (shared dashboards keep using the unscoped reads).
--
-- Safe + idempotent. Run AFTER migration 0010 (which adds the orders.owner
-- column). Re-runs `create or replace` — no DROP needed.
-- ─────────────────────────────────────────────────────────────────────────

create or replace function public.search_orders(
  p_status  text        default null,
  p_start   timestamptz default null,
  p_end     timestamptz default null,
  p_search  text        default null,
  p_product text        default null,
  p_markets text[]      default null,
  p_owner   text        default null,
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

grant execute on function public.search_orders(text, timestamptz, timestamptz, text, text, text[], text, int, int)
  to anon, authenticated;


create or replace function public.get_order_status_counts(
  p_start   timestamptz default null,
  p_end     timestamptz default null,
  p_search  text        default null,
  p_product text        default null,
  p_markets text[]      default null,
  p_owner   text        default null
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
  )
  select coalesce(json_object_agg(status, c), '{}'::json)
  from (select status, count(*) as c from filtered group by status) s;
$$;

grant execute on function public.get_order_status_counts(timestamptz, timestamptz, text, text, text[], text)
  to anon, authenticated;


-- Per-seller orders today, for the Dashboard "Seller Performance" widget.
create or replace function public.get_seller_orders_for_range(
  p_start timestamptz,
  p_end   timestamptz
)
returns table (owner text, orders_count bigint, revenue numeric, leads bigint, conversions bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(o.owner, 'ismail')                                       as owner,
    count(*)                                                          as orders_count,
    coalesce(sum(o.total), 0)                                         as revenue,
    count(*) filter (where o.status = 'pending')                       as leads,
    count(*) filter (where o.status in ('delivered', 'done'))          as conversions
  from orders o
  where o.created_at >= p_start and o.created_at < p_end
  group by coalesce(o.owner, 'ismail');
$$;

grant execute on function public.get_seller_orders_for_range(timestamptz, timestamptz)
  to anon, authenticated;
