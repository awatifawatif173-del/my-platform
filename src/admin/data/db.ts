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
  address: string | null;
  total: number;
  items: { name: string; image: string; qty: number; sku?: string; productId?: string; unit?: number; color?: string; size?: string; offer?: string }[];
  shipping_status: string | null;
  shipping_ref: string | null;
  shipping_error: string | null;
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
    address: r.address ?? '',
    total: r.total,
    items: r.items ?? [],
    shippingStatus: r.shipping_status ?? undefined,
    shippingRef: r.shipping_ref ?? undefined,
    shippingError: r.shipping_error ?? undefined,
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
  };
}

// ──────────────────────────────────────────────────────────────
// ORDERS
// ──────────────────────────────────────────────────────────────
export async function fetchOrders(): Promise<AdminOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) { console.error('[db] fetchOrders', error); return []; }
  return (data as OrderRow[]).map(rowToOrder);
}

export async function insertOrder(order: AdminOrder): Promise<boolean> {
  const base = {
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
  // Persist the full address too; if that column hasn't been migrated yet,
  // retry WITHOUT it so a live order is never lost (ads are running).
  let { error } = await supabase.from('orders').insert({ ...base, address: order.address ?? '' });
  if (error && isUndefinedColumnError(error)) {
    ({ error } = await supabase.from('orders').insert(base));
  }
  if (error) { console.error('[db] insertOrder', error); return false; }
  window.dispatchEvent(new CustomEvent('cauri:new-order', { detail: order }));
  return true;
}

export async function deleteOrderDB(id: string): Promise<void> {
  const { error } = await supabase.from('orders').delete().eq('id', id);
  if (error) console.error('[db] deleteOrder', error);
}

export async function deleteOrdersDB(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await supabase.from('orders').delete().in('id', ids);
  if (error) console.error('[db] deleteOrders', error);
}

export async function updateOrderStatusDB(id: string, status: OrderStatus): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', id);
  if (error) console.error('[db] updateOrderStatus', error);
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
      (payload) => onNew(rowToOrder(payload.new as OrderRow)),
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'orders' },
      (payload) => {
        // Dispatch a generic event so other components can refresh
        window.dispatchEvent(new CustomEvent('cauri:order-updated', { detail: rowToOrder(payload.new as OrderRow) }));
      },
    )
    .subscribe();

  return () => { void supabase.removeChannel(channel); };
}

// ──────────────────────────────────────────────────────────────
// PRODUCTS
// ──────────────────────────────────────────────────────────────
export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) { console.error('[db] fetchProducts', error); return []; }
  return (data as ProductRow[]).map(rowToProduct);
}

// PostgreSQL error code 42703 = undefined column. We retry without `images`
// so the admin keeps working until the user runs:
//   ALTER TABLE products ADD COLUMN images jsonb DEFAULT '[]'::jsonb;
function isUndefinedColumnError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return err.code === '42703' || /column .* does not exist/i.test(err.message ?? '');
}

export async function updateProductDB(
  id: string,
  updates: Partial<Omit<Product, 'id' | 'sales' | 'views'>>,
): Promise<void> {
  const { error } = await supabase.from('products').update(updates).eq('id', id);
  if (error) {
    if (isUndefinedColumnError(error) && 'images' in updates) {
      const { images: _images, ...rest } = updates;
      const { error: retryErr } = await supabase.from('products').update(rest).eq('id', id);
      if (retryErr) console.error('[db] updateProduct (no-images retry)', retryErr);
      return;
    }
    console.error('[db] updateProduct', error);
  }
}

export async function deleteProductDB(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) console.error('[db] deleteProduct', error);
}

export async function insertProductDB(p: Omit<Product, 'sales' | 'views'>): Promise<void> {
  const payload = { ...p, sales: 0, views: 0 };
  const { error } = await supabase.from('products').insert(payload);
  if (error) {
    if (isUndefinedColumnError(error)) {
      const { images: _images, ...rest } = payload;
      const { error: retryErr } = await supabase.from('products').insert(rest);
      if (retryErr) console.error('[db] insertProduct (no-images retry)', retryErr);
      return;
    }
    console.error('[db] insertProduct', error);
  }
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
