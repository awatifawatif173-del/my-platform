import type { AdminOrder, OrderStatus } from './mock';

const STORAGE_KEY = 'cauri_orders_v1';

export function getStoredOrders(): AdminOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as AdminOrder[];
  } catch {
    return [];
  }
}

export function saveOrder(order: AdminOrder): void {
  try {
    const existing = getStoredOrders();
    // Avoid duplicates
    if (existing.some((o) => o.id === order.id)) return;
    existing.unshift(order);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.slice(0, 500)));
    // Dispatch event so admin tab can react
    window.dispatchEvent(new CustomEvent('cauri:new-order', { detail: order }));
  } catch {}
}

export function updateOrderStatus(id: string, status: OrderStatus): void {
  try {
    const orders = getStoredOrders();
    const idx = orders.findIndex((o) => o.id === id);
    if (idx >= 0) {
      orders[idx] = { ...orders[idx], status };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    }
  } catch {}
}

export function clearStoredOrders(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}
