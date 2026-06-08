/**
 * Supabase service layer — single source of truth for all DB operations.
 * Replaces the old localStorage orders-store.ts.
 */
import { supabase } from '../../lib/supabase';
import type { AdminOrder, OrderStatus } from './mock';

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
  total: number;
  items: { name: string; image: string; qty: number; color?: string; size?: string; offer?: string }[];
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
  upsells: { label: string; quantity: number; price: number }[] | null;
  download_url: string;
  country: string | null;
  seller: string | null;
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
  upsells: { label: string; quantity: number; price: number }[];
  download_url: string;
  /** ISO country code (the order's COUNTRY CODE for the carrier). */
  country: string;
  /** Seller account that fulfils the order (Codinafrica account id). Default 'us'. */
  seller: string;
}

// ──────────────────────────────────────────────────────────────
// Mappers
// ──────────────────────────────────────────────────────────────
function rowToOrder(r: OrderRow): AdminOrder {
  return {
    id: r.id,
    date: r.created_at,
    status: r.status as OrderStatus,
    paymentStatus: r.payment_status as 'unpaid' | 'paid',
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    customerEmail: r.customer_email,
    market: r.market,
    total: r.total,
    items: r.items ?? [],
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
    upsells: r.upsells ?? [],
    download_url: r.download_url ?? '',
    country: r.country ?? '',
    seller: r.seller ?? 'us',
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
  const { error } = await supabase.from('orders').insert({
    id: order.id,
    status: order.status,
    payment_status: order.paymentStatus,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    customer_email: order.customerEmail,
    market: order.market,
    total: order.total,
    items: order.items,
  });
  if (error) console.error('[db] insertOrder', error);
  else {
    invalidateOrdersCache();
    window.dispatchEvent(new CustomEvent('cauri:new-order', { detail: order }));
  }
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
// PRODUCTS
// ──────────────────────────────────────────────────────────────
// Light columns for list/grid views. Deliberately EXCLUDES the heavy fields —
// the `description` HTML (which can embed several base64 funnel banners), the
// `images` gallery, SEO text, colors and sizes — so the admin list downloads
// kilobytes instead of megabytes. The full record is fetched lazily on edit.
const PRODUCT_LIST_COLUMNS =
  'id,name,image,price,original_price,status,type,sales,views,sku,seo_slug,country,seller,upsells,created_at';

export async function fetchProducts(force = false): Promise<Product[]> {
  if (!force && productsCache && Date.now() - productsCache.ts < PRODUCTS_TTL_MS) {
    return productsCache.data;
  }
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_LIST_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) { console.error('[db] fetchProducts', error); return productsCache?.data ?? []; }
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
    for (const c of ['country', 'seller', 'images']) if (c in body) { delete body[c]; dropped = true; }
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

export async function insertProductDB(p: Omit<Product, 'sales' | 'views'>): Promise<void> {
  await writeProduct({ ...p, sales: 0, views: 0 });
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
