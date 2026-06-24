/**
 * Supabase service layer — single source of truth for all DB operations.
 * Replaces the old localStorage orders-store.ts.
 */
import { supabase } from '../../lib/supabase';
import type { AdminOrder, OrderStatus } from './mock';
import { getActiveOwner } from './activeOwner';

// ──────────────────────────────────────────────────────────────
// Row types (snake_case as stored in Postgres)
// ──────────────────────────────────────────────────────────────
interface OrderRow {
  id: string;
  status: string;
  payment_status: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  market: string;
  customer_address?: string | null;
  total: number;
  items: {
    name: string; image: string; qty: number; color?: string; size?: string; offer?: string;
    sku?: string; productId?: string; unitPrice?: number; seller?: string; carrier?: string; address?: string;
  }[];
  created_at: string;
}

interface ProductRow {
  id: string;
  name: string;
  image: string;
  images: string[] | null;
  price: number;
  original_price: number;
  status: string;
  type: string;
  sales: number;
  views: number;
  sku: string;
  description: string;
  seo_title: string;
  seo_desc: string;
  seo_slug: string;
  colors: { name: string; hex: string }[] | null;
  sizes: string[] | null;
  size_skus: Record<string, string> | null;
  upsells: { label: string; quantity: number; price: number; unit?: string; comparePrice?: number }[] | null;
  download_url: string;
  country: string | null;
  seller: string | null;
  owner: string | null;
  matricule: string | null;
  carrier: string | null;
  hide_nav: boolean | null;
  created_at: string;
}

// Full product type used across admin + storefront
export interface Product {
  id: string;
  name: string;
  image: string;
  images: string[];
  price: number;
  original_price: number;
  status: string;
  type: string;
  sales: number;
  views: number;
  sku: string;
  description: string;
  seo_title: string;
  seo_desc: string;
  seo_slug: string;
  colors: { name: string; hex: string }[];
  sizes: string[];
  /** Per-size SKU map { "L": "SKU-L", … } for multi-SKU products. */
  size_skus: Record<string, string>;
  upsells: { label: string; quantity: number; price: number; unit?: string; comparePrice?: number }[];
  download_url: string;
  /** ISO country code (the order's COUNTRY CODE for the carrier). */
  country: string;
  /** Seller account that fulfils the order (Codinafrica account id). Default 'us'. */
  seller: string;
  /** Workspace owner login (ismail/simo/younes). Default 'ismail' for legacy rows. */
  owner: string;
  /** Internal product reference (e.g. "B17") — searchable, mirrors Drive/Sheets. */
  matricule: string;
  /** Carrier slug that fulfils this product's orders (cod_in_africa, codpay…). */
  carrier: string;
  /** Hide the storefront top nav on this product page (focused landing). */
  hide_nav: boolean;
}

// ──────────────────────────────────────────────────────────────
// Mappers
// ──────────────────────────────────────────────────────────────
function rowToOrder(r: OrderRow): AdminOrder {
  const items = r.items ?? [];
  // The full address rides inside the items jsonb (so it survives the
  // search_orders RPC, which only returns a fixed column set + items). Fall back
  // to a dedicated column if one ever exists.
  const address = r.customer_address ?? items.find((i) => i.address)?.address ?? '';
  return {
    id: r.id,
    date: r.created_at,
    status: r.status as OrderStatus,
    paymentStatus: r.payment_status as 'unpaid' | 'paid',
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    customerEmail: r.customer_email,
    market: r.market,
    address,
    total: r.total,
    items,
  };
}

function rowToProduct(r: ProductRow): Product {
  return {
    id: r.id,
    name: r.name,
    image: r.image ?? '',
    images: Array.isArray(r.images) ? r.images : [],
    price: r.price,
    original_price: r.original_price ?? 0,
    status: r.status,
    type: r.type ?? 'physical',
    sales: r.sales ?? 0,
    views: r.views ?? 0,
    sku: r.sku ?? '',
    description: r.description ?? '',
    seo_title: r.seo_title ?? '',
    seo_desc: r.seo_desc ?? '',
    seo_slug: r.seo_slug ?? '',
    colors: r.colors ?? [],
    sizes: r.sizes ?? [],
    size_skus: (r.size_skus && typeof r.size_skus === 'object') ? r.size_skus : {},
    upsells: r.upsells ?? [],
    download_url: r.download_url ?? '',
    country: r.country ?? '',
    seller: r.seller ?? 'us',
    // Legacy rows (owner null/missing) belong to the default workspace 'ismail'.
    owner: r.owner ?? 'ismail',
    matricule: r.matricule ?? '',
    carrier: r.carrier ?? '',
    hide_nav: r.hide_nav ?? false,
  };
}

// ──────────────────────────────────────────────────────────────
// Short-lived caches. The admin reads orders from 3 pages (Dashboard, Orders,
// Customers) and products from 3 (Products, Store, Statistics); without a cache
// every navigation re-downloads the same heavy rows. Mutations invalidate
// immediately and `force` bypasses the cache (e.g. the manual refresh button).
// ──────────────────────────────────────────────────────────────
const ORDERS_TTL_MS = 30_000;
let ordersCache: { data: AdminOrder[]; ts: number } | undefined;
function invalidateOrdersCache() { ordersCache = undefined; }

const PRODUCTS_TTL_MS = 60_000;
// Single global cache — the workspace filter is applied client-side in the
// Products list now, not at fetch time, so one cache is enough for everyone.
let productsCache: { data: Product[]; ts: number } | undefined;
function invalidateProductsCache() { productsCache = undefined; }

// ──────────────────────────────────────────────────────────────
// ORDERS
// ──────────────────────────────────────────────────────────────
export async function fetchOrders(force = false): Promise<AdminOrder[]> {
  if (!force && ordersCache && Date.now() - ordersCache.ts < ORDERS_TTL_MS) {
    return ordersCache.data;
  }
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) { console.error('[db] fetchOrders', error); return ordersCache?.data ?? []; }
  const mapped = (data as OrderRow[]).map(rowToOrder);
  ordersCache = { data: mapped, ts: Date.now() };
  return mapped;
}

export async function insertOrder(order: AdminOrder): Promise<void> {
  const payload: Record<string, unknown> = {
    id: order.id,
    status: order.status,
    payment_status: order.paymentStatus,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    customer_email: order.customerEmail,
    market: order.market,
    total: order.total,
    items: order.items,
  };
  if (order.owner) payload.owner = order.owner;
  let { error } = await supabase.from('orders').insert(payload);
  if (error && isUndefinedColumnError(error) && 'owner' in payload) {
    // Migration 0010 not applied yet — degrade gracefully.
    delete payload.owner;
    const retry = await supabase.from('orders').insert(payload);
    error = retry.error;
  }
  // Transient network/5xx errors would silently drop the order while the pixel
  // still fired Purchase — the exact "Facebook shows more than the platform"
  // gap. Retry a couple of times (backoff) before giving up. The id is the
  // primary key, so a duplicate from a racing retry is rejected, never doubled.
  for (let attempt = 0; error && attempt < 2; attempt++) {
    if (isDuplicateKeyError(error)) { error = null; break; }
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    const retry = await supabase.from('orders').insert(payload);
    error = retry.error;
  }
  if (error) console.error('[db] insertOrder', error);
  else {
    invalidateOrdersCache();
    window.dispatchEvent(new CustomEvent('cauri:new-order', { detail: order }));
  }
}

/** A unique-violation (the row already exists) — treat as success, not a retry. */
function isDuplicateKeyError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return err.code === '23505' || /duplicate key|already exists/i.test(err.message ?? '');
}

export async function deleteOrderDB(id: string): Promise<void> {
  const { error } = await supabase.from('orders').delete().eq('id', id);
  if (error) console.error('[db] deleteOrder', error);
  else invalidateOrdersCache();
}

export async function deleteOrdersDB(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await supabase.from('orders').delete().in('id', ids);
  if (error) console.error('[db] deleteOrders', error);
  else invalidateOrdersCache();
}

export async function updateOrderStatusDB(id: string, status: OrderStatus): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', id);
  if (error) console.error('[db] updateOrderStatus', error);
  else invalidateOrdersCache();
}

/**
 * Subscribe to new inserts on the orders table.
 * Returns an unsubscribe function.
 */
export function subscribeToOrders(onNew: (order: AdminOrder) => void): () => void {
  const name = `orders-rt-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const channel = supabase
    .channel(name)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'orders' },
      (payload) => { invalidateOrdersCache(); onNew(rowToOrder(payload.new as OrderRow)); },
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'orders' },
      (payload) => {
        // Dispatch a generic event so other components can refresh
        invalidateOrdersCache();
        window.dispatchEvent(new CustomEvent('cauri:order-updated', { detail: rowToOrder(payload.new as OrderRow) }));
      },
    )
    .subscribe();

  return () => { void supabase.removeChannel(channel); };
}

// ──────────────────────────────────────────────────────────────
// DASHBOARD METRICS (single aggregated RPC — no raw order logs pulled)
// ──────────────────────────────────────────────────────────────
export interface DashboardMetrics {
  total_orders: number;
  gross_revenue: number;
  net_profit: number;
  avg_basket: number;
  new_customers: number;
  product_views: number;
  conversions: number;
  conversion_rate: number;
  orders_trend: number[];
}

const EMPTY_METRICS: DashboardMetrics = {
  total_orders: 0, gross_revenue: 0, net_profit: 0, avg_basket: 0,
  new_customers: 0, product_views: 0, conversions: 0, conversion_rate: 0,
  orders_trend: [],
};

/** Every dashboard KPI for [start, end) in one DB round-trip. */
export async function fetchDashboardMetrics(start: Date, end: Date): Promise<DashboardMetrics> {
  const { data, error } = await supabase.rpc('get_dashboard_metrics', {
    start_date: start.toISOString(),
    end_date: end.toISOString(),
  });
  if (error) { console.error('[db] fetchDashboardMetrics', error); return EMPTY_METRICS; }
  const m = (data ?? {}) as Record<string, unknown>;
  const num = (v: unknown) => Number(v) || 0;
  return {
    total_orders: num(m.total_orders),
    gross_revenue: num(m.gross_revenue),
    net_profit: num(m.net_profit),
    avg_basket: num(m.avg_basket),
    new_customers: num(m.new_customers),
    product_views: num(m.product_views),
    conversions: num(m.conversions),
    conversion_rate: num(m.conversion_rate),
    orders_trend: Array.isArray(m.orders_trend) ? m.orders_trend.map(num) : [],
  };
}

/** A small, bounded list of the newest orders (for the dashboard preview). */
export async function fetchRecentOrders(limit = 6): Promise<AdminOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('id,status,payment_status,customer_name,customer_phone,customer_email,market,total,items,created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) { console.error('[db] fetchRecentOrders', error); return []; }
  return (data as OrderRow[]).map(rowToOrder);
}

// ──────────────────────────────────────────────────────────────
// ORDERS — server-side search + pagination (never loads all rows)
// ──────────────────────────────────────────────────────────────
export interface OrderSearchParams {
  status?: OrderStatus | 'all';
  start?: Date;
  end?: Date;
  search?: string;
  product?: string;
  /** Lowercased city list for a country filter (null/empty = all). */
  markets?: string[];
  /** Workspace owner filter (ismail/simo/younes), or 'all'/undefined for all. */
  owner?: string;
  /** Carrier/service slug filter (cod_in_africa, ml_ship_africa…), or 'all'. */
  carrier?: string;
  page?: number;     // 1-based
  pageSize?: number; // default 20
}

export interface OrderPage {
  rows: AdminOrder[];
  total: number;
  page: number;
  pageSize: number;
}

interface SearchOrderRow extends OrderRow { total_count: number }

/** Shared filter args WITHOUT the owner scope. */
function scopeArgsBase(p: Omit<OrderSearchParams, 'status' | 'page' | 'pageSize'>) {
  return {
    p_start: p.start ? p.start.toISOString() : null,
    p_end: p.end ? p.end.toISOString() : null,
    p_search: p.search?.trim() || null,
    p_product: p.product && p.product !== 'all' ? p.product : null,
    p_markets: p.markets && p.markets.length > 0 ? p.markets : null,
  };
}

/** True when the RPC rejected the call because it doesn't know an argument yet
 *  (e.g. p_owner from migration 0011, p_carrier from 0019) — PostgREST can't
 *  find a matching overload. */
function isMissingFunctionOrArg(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const msg = err.message ?? '';
  return err.code === 'PGRST202'
    || /could not find the function/i.test(msg)
    || /function .* does not exist/i.test(msg)
    || /p_owner/i.test(msg)
    || /p_carrier/i.test(msg);
}

/**
 * Call an orders RPC, degrading gracefully when the deployed function predates a
 * newer optional argument. We try the full arg-set, then drop p_carrier
 * (migration 0019 unapplied), then drop p_owner (migration 0011 unapplied).
 */
async function callOrdersRpc(
  fn: 'search_orders' | 'get_order_status_counts',
  base: Record<string, unknown>,
  extra: { owner: string | null; carrier: string | null },
) {
  const variants: Record<string, unknown>[] = [];
  const full = { ...base };
  if (extra.owner) full.p_owner = extra.owner;
  if (extra.carrier) full.p_carrier = extra.carrier;
  variants.push(full);
  if (extra.carrier) {
    const v = { ...base };
    if (extra.owner) v.p_owner = extra.owner;
    variants.push(v); // drop p_carrier
  }
  if (extra.owner) variants.push({ ...base }); // drop p_owner (and p_carrier)

  let res = await supabase.rpc(fn, variants[0]);
  for (let i = 1; i < variants.length; i++) {
    if (!res.error || !isMissingFunctionOrArg(res.error)) break;
    res = await supabase.rpc(fn, variants[i]);
  }
  return res;
}

/**
 * One server-filtered, server-paginated page of orders + the total match count.
 *
 * The owner argument is now an *explicit* OrderSearchParams.owner field (driven
 * by the "Vendeur" filter chip on the Orders page) instead of a hidden active
 * workspace. When the deployed RPC has no `p_owner` yet (migration 0011 not
 * applied), the call retries without it so orders stay visible.
 */
export async function fetchOrdersPage(params: OrderSearchParams): Promise<OrderPage> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, params.pageSize ?? 20);
  const base = {
    ...scopeArgsBase(params),
    p_status: params.status && params.status !== 'all' ? params.status : null,
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize,
  };
  const owner = params.owner && params.owner !== 'all' ? params.owner.toLowerCase() : null;
  const carrier = params.carrier && params.carrier !== 'all' ? params.carrier.toLowerCase() : null;

  const res = await callOrdersRpc('search_orders', base, { owner, carrier });
  if (res.error) { console.error('[db] fetchOrdersPage', res.error); return { rows: [], total: 0, page, pageSize }; }
  const list = (res.data ?? []) as SearchOrderRow[];
  return {
    rows: list.map(rowToOrder),
    total: list.length > 0 ? Number(list[0].total_count) || 0 : 0,
    page,
    pageSize,
  };
}

/** Per-status counts for the current filter scope (drives the status pills). */
export async function fetchOrderStatusCounts(
  params: Omit<OrderSearchParams, 'status' | 'page' | 'pageSize'>,
): Promise<{ counts: Partial<Record<OrderStatus, number>>; total: number }> {
  const base = scopeArgsBase(params);
  const owner = params.owner && params.owner !== 'all' ? params.owner.toLowerCase() : null;
  const carrier = params.carrier && params.carrier !== 'all' ? params.carrier.toLowerCase() : null;

  const res = await callOrdersRpc('get_order_status_counts', base, { owner, carrier });
  if (res.error) { console.error('[db] fetchOrderStatusCounts', res.error); return { counts: {}, total: 0 }; }
  const counts = (res.data ?? {}) as Partial<Record<OrderStatus, number>>;
  const total = Object.values(counts).reduce((s, n) => s + (Number(n) || 0), 0);
  return { counts, total };
}

// ──────────────────────────────────────────────────────────────
// PRODUCTS
// ──────────────────────────────────────────────────────────────
// Light columns for list/grid views. Deliberately EXCLUDES the heavy fields —
// the `description` HTML (which can embed several base64 funnel banners), the
// `images` gallery, SEO text, colors and sizes — so the admin list downloads
// kilobytes instead of megabytes. The full record is fetched lazily on edit.
const PRODUCT_LIST_COLUMNS =
  'id,name,image,price,original_price,status,type,sales,views,sku,matricule,seo_slug,country,seller,owner,upsells,created_at';
// Same set WITHOUT `owner` — used when the owner column hasn't been added yet
// (migration 0010 not applied), so the query never hard-fails.
const PRODUCT_LIST_COLUMNS_NO_OWNER =
  'id,name,image,price,original_price,status,type,sales,views,sku,seo_slug,country,seller,upsells,created_at';

export async function fetchProducts(force = false): Promise<Product[]> {
  if (!force && productsCache && Date.now() - productsCache.ts < PRODUCTS_TTL_MS) {
    return productsCache.data;
  }
  // Pull ALL products. The owner-filter is now a *display* filter applied in
  // ProductsPage, so every user sees the same global catalog and can narrow it
  // with the "Vendeur" chip.
  let data: unknown;
  let error: { code?: string; message?: string } | null;
  {
    const first = await supabase
      .from('products')
      .select(PRODUCT_LIST_COLUMNS)
      .order('created_at', { ascending: false });
    data = first.data; error = first.error;
    if (error && isUndefinedColumnError(error)) {
      // owner column missing → fetch the legacy column set; everything resolves
      // to owner 'ismail' in the mapper.
      const fb = await supabase
        .from('products')
        .select(PRODUCT_LIST_COLUMNS_NO_OWNER)
        .order('created_at', { ascending: false });
      data = fb.data; error = fb.error;
    }
  }

  if (error) {
    console.error('[db] fetchProducts', error);
    return productsCache?.data ?? [];
  }
  const mapped = (data as ProductRow[]).map(rowToProduct);
  productsCache = { data: mapped, ts: Date.now() };
  return mapped;
}

/** Full single product (all columns) — used when opening the editor. */
export async function fetchProductById(id: string): Promise<Product | null> {
  const { data, error } = await supabase.from('products').select('*').eq('id', id).maybeSingle();
  if (error) { console.error('[db] fetchProductById', error); return null; }
  return data ? rowToProduct(data as ProductRow) : null;
}

// A column the schema doesn't have yet. PostgREST reports this as either the
// Postgres code 42703 ("column ... does not exist") or PGRST204 ("Could not
// find the '...' column ... in the schema cache"). We strip the offending
// column and retry, so the admin keeps working before a migration is applied
// (e.g. `images`, `country`, or the new `seller`).
function isUndefinedColumnError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const msg = err.message ?? '';
  return err.code === '42703' || err.code === 'PGRST204'
    || /column .* does not exist/i.test(msg)
    || /could not find .* column/i.test(msg);
}

/** Best-effort extraction of the offending column name from the error. */
function missingColumnName(err: { message?: string } | null): string | null {
  const msg = err?.message ?? '';
  const m = msg.match(/'([^']+)' column/) || msg.match(/column "([^"]+)"/) || msg.match(/column ([a-z0-9_]+)/i);
  return m ? m[1] : null;
}

/**
 * Insert (or update when `id` is given) a product, stripping any column the
 * schema doesn't have yet and retrying — so a missing migration never makes
 * product saving hard-fail.
 */
async function writeProduct(payload: Record<string, unknown>, id?: string): Promise<void> {
  const body = { ...payload };
  for (let attempt = 0; attempt < 5; attempt++) {
    const { error } = id
      ? await supabase.from('products').update(body).eq('id', id)
      : await supabase.from('products').insert(body);
    if (!error) { invalidateProductsCache(); return; }
    if (!isUndefinedColumnError(error)) { console.error('[db] writeProduct', error); return; }
    const col = missingColumnName(error);
    if (col && col in body) { delete body[col]; continue; }
    // Column name not parseable — drop known-optional new columns and retry.
    let dropped = false;
    for (const c of ['country', 'seller', 'images', 'owner', 'matricule', 'size_skus', 'carrier', 'hide_nav']) if (c in body) { delete body[c]; dropped = true; }
    if (!dropped) { console.error('[db] writeProduct (unresolved column)', error); return; }
  }
  console.error('[db] writeProduct: too many missing columns');
}

export async function updateProductDB(
  id: string,
  updates: Partial<Omit<Product, 'id' | 'sales' | 'views'>>,
): Promise<void> {
  await writeProduct(updates as Record<string, unknown>, id);
}

export async function deleteProductDB(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) console.error('[db] deleteProduct', error);
  else invalidateProductsCache();
}

export async function insertProductDB(
  p: Omit<Product, 'sales' | 'views'>,
  /** Override the owner (used by "Duplicate to seller"). */
  ownerOverride?: string,
): Promise<void> {
  // Respect the owner the merchant explicitly picked in the form. Only fall back
  // to the active workspace when neither an override nor a form value is set, so
  // re-editing a product never silently re-assigns it to another seller.
  const formOwner = (p as { owner?: string }).owner;
  const owner = (ownerOverride ?? (formOwner && formOwner.trim()) ?? getActiveOwner() ?? 'ismail').toLowerCase();
  await writeProduct({ ...p, sales: 0, views: 0, owner });
}

// ──────────────────────────────────────────────────────────────
// SELLER PERFORMANCE (per-seller orders, for the dashboard widget)
// ──────────────────────────────────────────────────────────────
export interface SellerPerformanceRow {
  owner: string;
  orders: number;
  revenue: number;
  leads: number;
  conversions: number;
  conversionRate: number;
}

/** Per-seller orders + revenue + leads + conversions for [start, end). */
export async function fetchSellerPerformance(start: Date, end: Date): Promise<SellerPerformanceRow[]> {
  const { data, error } = await supabase.rpc('get_seller_orders_for_range', {
    p_start: start.toISOString(),
    p_end: end.toISOString(),
  });
  if (error) { console.error('[db] fetchSellerPerformance', error); return []; }
  return (data ?? []).map((r: { owner: string; orders_count: number; revenue: number; leads: number; conversions: number }) => {
    const orders = Number(r.orders_count) || 0;
    const conversions = Number(r.conversions) || 0;
    return {
      owner: r.owner,
      orders,
      revenue: Number(r.revenue) || 0,
      leads: Number(r.leads) || 0,
      conversions,
      conversionRate: orders > 0 ? (conversions / orders) * 100 : 0,
    };
  });
}

// ──────────────────────────────────────────────────────────────
// PRODUCT ENGAGEMENT (unique views + real sales, per product)
// ──────────────────────────────────────────────────────────────
// Powered by the `get_product_engagement()` SQL function (migration 0006),
// which returns one pre-aggregated row per product:
//   uniqueViews = COUNT(DISTINCT visitor_id)
//   sales       = COUNT(DISTINCT visitor_id) WHERE converted
// A single indexed aggregate query — no per-row N+1, no table dump — so the
// Products list can show live reach/sales without lag.
export interface ProductEngagement { uniqueViews: number; sales: number; }

const ENGAGEMENT_TTL_MS = 60_000;
let engagementCache: { data: Map<string, ProductEngagement>; ts: number } | undefined;

export async function fetchProductEngagement(force = false): Promise<Map<string, ProductEngagement>> {
  if (!force && engagementCache && Date.now() - engagementCache.ts < ENGAGEMENT_TTL_MS) {
    return engagementCache.data;
  }
  const { data, error } = await supabase.rpc('get_product_engagement');
  if (error) { console.error('[db] fetchProductEngagement', error); return engagementCache?.data ?? new Map(); }
  const map = new Map<string, ProductEngagement>();
  for (const r of (data ?? []) as { product_id: string; unique_views: number; sales: number }[]) {
    map.set(r.product_id, { uniqueViews: Number(r.unique_views) || 0, sales: Number(r.sales) || 0 });
  }
  engagementCache = { data: map, ts: Date.now() };
  return map;
}

// ──────────────────────────────────────────────────────────────
// LEADS
// ──────────────────────────────────────────────────────────────
export async function insertLead(lead: {
  name: string;
  phone: string;
  email?: string;
  city?: string;
  source?: string;
}): Promise<void> {
  const { error } = await supabase.from('leads').insert({
    name: lead.name,
    phone: lead.phone,
    email: lead.email ?? '',
    city: lead.city ?? '',
    source: lead.source ?? 'checkout',
  });
  if (error) console.error('[db] insertLead', error);
}
