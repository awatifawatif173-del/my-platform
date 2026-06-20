/**
 * Direct carrier sync (COD in Africa) — the native replacement for the Google
 * Sheets relay. Posts each placed order to our /api/cod-sync serverless function
 * which looks up the seller's credentials and forwards it to the carrier.
 *
 * SAFETY: identical contract to sheetSync — runs AFTER the order is saved,
 * fire-and-forget, never throws, and can never block or break checkout. If the
 * server has no credentials for the seller it simply skips.
 */
import type { CheckoutLineItem } from '../components/CheckoutSheet';
import { countryCodeFromPhone } from './sheetSync';
import { DEFAULT_CARRIER } from './carriers';

const env = (import.meta as { env?: Record<string, string> }).env ?? {};
const STORE_NAME = env.VITE_SHEET_STORE_NAME || 'Cauri Shop';

/** Public Supabase creds (anon key is already shipped in the client bundle).
 *  Passed to /api/cod-sync so the credential lookup never depends on the
 *  serverless function having its own env vars configured. */
export function publicSupabaseCreds(): { url: string; key: string } {
  return { url: env.VITE_SUPABASE_URL || '', key: env.VITE_SUPABASE_ANON_KEY || '' };
}

export interface CarrierOrderInput {
  orderRef: string;
  fullName: string;
  phone: string;
  /** The single "Adresse & Ville" checkout field. */
  addressCity: string;
  items: CheckoutLineItem[];
}

/** Push one order to the carrier via the serverless sync. Fire-and-forget. */
export function syncOrderToCarrier(o: CarrierOrderInput): void {
  try {
    const first = o.items[0];
    const sellerTag = (first?.seller || 'us').toLowerCase();
    // The product's chosen carrier (falls back to the default for untouched products).
    const provider = (first?.carrier || DEFAULT_CARRIER).toLowerCase();
    // City = last comma segment; address = the full field (carrier wants both).
    const city = o.addressCity.split(',').pop()?.trim() || o.addressCity.trim();
    const total = o.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const countryCode = first?.country || countryCodeFromPhone(o.phone) || '';

    const order = {
      id: o.orderRef,
      customerName: o.fullName.trim(),
      phone: o.phone.trim(),
      countryCode,
      city,
      address: o.addressCity.trim(),
      total,
      storeName: STORE_NAME,
      items: o.items.map((it) => ({
        sku: it.sku || '',
        quantity: it.quantity * (it.packQuantity ?? 1),
        price: Math.round(it.unitPrice * it.quantity),
      })),
    };

    void fetch('/api/cod-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, sellerTag, order, sb: publicSupabaseCreds() }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* never break checkout */
  }
}
