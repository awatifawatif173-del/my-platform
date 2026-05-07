/**
 * Supabase service layer — single source of truth for all DB operations.
 * Replaces the old localStorage orders-store.ts.
 */
import { supabase } from '../../lib/supabase';
import type { AdminOrder, AdminProduct, OrderStatus } from './mock';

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
  items: { name: string; image: string; qty: number }[];
  created_at: string;
}

interface ProductRow {
  id: string;
  name: string;
  image: string;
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
  created_at: string;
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

function rowToProduct(r: ProductRow): AdminProduct {
  return {
    id: r.id,
    name: r.name,
    image: r.image,
    price: r.price,
    status: r.status as AdminProduct['status'],
    type: r.type as AdminProduct['type'],
    sales: r.sales,
    views: r.views,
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
  else window.dispatchEvent(new CustomEvent('cauri:new-order', { detail: order }));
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
export async function fetchProducts(): Promise<AdminProduct[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) { console.error('[db] fetchProducts', error); return []; }
  return (data as ProductRow[]).map(rowToProduct);
}

export async function updateProductDB(
  id: string,
  updates: {
    name?: string;
    image?: string;
    price?: number;
    original_price?: number;
    status?: string;
    sku?: string;
    description?: string;
    seo_title?: string;
    seo_desc?: string;
    seo_slug?: string;
  },
): Promise<void> {
  const { error } = await supabase.from('products').update(updates).eq('id', id);
  if (error) console.error('[db] updateProduct', error);
}

export async function deleteProductDB(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) console.error('[db] deleteProduct', error);
}

export async function insertProductDB(p: {
  id: string;
  name: string;
  image: string;
  price: number;
  original_price: number;
  status: string;
  type: string;
  sku: string;
  description: string;
  seo_title: string;
  seo_desc: string;
  seo_slug: string;
}): Promise<void> {
  const { error } = await supabase.from('products').insert({ ...p, sales: 0, views: 0 });
  if (error) console.error('[db] insertProduct', error);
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
