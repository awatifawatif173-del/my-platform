-- ─────────────────────────────────────────────────────────────────────────
-- PHASE 1 — Zero-latency dashboard metrics.
--
-- get_dashboard_metrics(start_date, end_date) computes every KPI the dashboard
-- needs in ONE round-trip, entirely on the database via indexed scans, and
-- returns a single JSON payload. The client no longer pulls raw order logs to
-- reduce them in JS.
--
-- Window is half-open [start_date, end_date).
--
-- Metric definitions:
--   total_orders    COUNT(*) of orders in range
--   gross_revenue   SUM(total) of every order in range (booked revenue)
--   net_profit      SUM(total) of orders actually delivered (status delivered/done)
--                   = realized COD revenue. NOTE: true margin needs a per-product
--                   cost (COGS) column, which the schema does not have yet; until
--                   then "net profit" = realized/collected revenue.
--   avg_basket      gross_revenue / total_orders (rounded)
--   new_customers   distinct customer_phone in range
--   product_views   product_views rows first seen in range (unique product×visitor)
--   conversions     of those, how many converted
--   conversion_rate conversions / product_views * 100 (2 dp)
--   orders_trend    12 equal time-buckets across the window (order counts) for
--                   the sparkline — keeps the whole dashboard a single payload.
--
-- SECURITY DEFINER + grant so the anon-key admin can call it. Returns only
-- aggregates, never raw rows. Safe + idempotent.
-- ─────────────────────────────────────────────────────────────────────────

create or replace function public.get_dashboard_metrics(start_date timestamptz, end_date timestamptz)
returns json
language sql
stable
security definer
set search_path = public
as $$
  with o as (
    select total, status, customer_phone, created_at
    from orders
    where created_at >= start_date and created_at < end_date
  ),
  v as (
    select converted
    from product_views
    where first_seen >= start_date and first_seen < end_date
  ),
  trend as (
    select gs as bucket,
      (select count(*) from o
        where floor(
          extract(epoch from (o.created_at - start_date))
          / greatest(extract(epoch from (end_date - start_date)), 1) * 12
        ) = gs) as c
    from generate_series(0, 11) as gs
  )
  select json_build_object(
    'total_orders',    (select count(*) from o),
    'gross_revenue',   (select coalesce(sum(total), 0) from o),
    'net_profit',      (select coalesce(sum(total), 0) from o where status in ('delivered', 'done')),
    'avg_basket',      (select case when count(*) > 0
                                then round(coalesce(sum(total), 0)::numeric / count(*))
                                else 0 end from o),
    'new_customers',   (select count(distinct customer_phone) from o),
    'product_views',   (select count(*) from v),
    'conversions',     (select count(*) from v where converted),
    'conversion_rate', (select case when count(*) > 0
                                then round(count(*) filter (where converted)::numeric * 100 / count(*), 2)
                                else 0 end from v),
    'orders_trend',    (select coalesce(json_agg(c order by bucket), '[]'::json) from trend)
  );
$$;

grant execute on function public.get_dashboard_metrics(timestamptz, timestamptz) to anon, authenticated;
