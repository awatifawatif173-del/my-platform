/**
 * Google Sheets order sync — pushes each placed order into the merchant's
 * Google Sheet via a bound Apps Script Web App (see google-apps-script/Code.gs).
 *
 * SAFETY: this is completely decoupled from saving the order. It runs AFTER
 * `insertOrder`, fire-and-forget, never throws, and is a NO-OP until
 * VITE_SHEET_WEBHOOK_URL is set. It can never block or break checkout.
 *
 * Row format (matches the merchant's sheet exactly):
 *   ORDER ID | DATE | PRODUCT ID | CONSTUMER NAME | PHONE NUMBER | ADRESSE |
 *   CITY | UNIT PRICE | QUANTITY | STORE
 */

const WEBHOOK_URL = ((import.meta as { env?: Record<string, string> }).env?.VITE_SHEET_WEBHOOK_URL) || '';
const STORE_NAME = ((import.meta as { env?: Record<string, string> }).env?.VITE_SHEET_STORE_NAME) || 'Cauri Store';

export interface SheetItem {
  /** Product SKU = COD/carrier PRODUCT ID (e.g. COD20803). */
  sku?: string;
  /** Pack price for the chosen offer. */
  unitPrice: number;
  /** Number of packs. */
  quantity: number;
  /** Units per pack (offer quantity). Default 1. */
  packQuantity?: number;
}

export interface SheetOrderInput {
  orderRef: string;
  fullName: string;
  phone: string;
  /** The single "Adresse & Ville" checkout field. */
  addressCity: string;
  items: SheetItem[];
  date?: Date;
}

export interface SheetRow {
  orderId: string;
  date: string;
  productId: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  unitPrice: number;
  quantity: number;
  store: string;
}

/** DD/MM/YYYY HH:mm:ss in a fixed timezone (store market), runtime-independent. */
export function formatSheetDate(d: Date, timeZone = 'Africa/Libreville'): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  let hh = g('hour');
  if (hh === '24') hh = '00';
  return `${g('day')}/${g('month')}/${g('year')} ${hh}:${g('minute')}:${g('second')}`;
}

/** Split "Zeng Libreville, Libreville" → { address: "Zeng Libreville", city: "Libreville" }. */
export function splitAddress(addressCity: string): { address: string; city: string } {
  const parts = addressCity.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length > 1) return { address: parts.slice(0, -1).join(', '), city: parts[parts.length - 1] };
  const v = addressCity.trim();
  return { address: v, city: v };
}

/** Build one sheet row per order line. */
export function buildSheetRows(o: SheetOrderInput, storeName = STORE_NAME): SheetRow[] {
  const date = formatSheetDate(o.date ?? new Date());
  const { address, city } = splitAddress(o.addressCity);
  return o.items.map((it) => {
    const pack = it.packQuantity ?? 1;
    return {
      orderId: o.orderRef,
      date,
      productId: it.sku ?? '',
      customerName: o.fullName.trim(),
      phone: o.phone.trim(),
      address,
      city,
      // Total price the customer actually paid for this line — NOT divided per
      // unit (per merchant request). e.g. a 2-pack at 57 800 → 57 800.
      unitPrice: Math.round(it.unitPrice * it.quantity),
      // Number of physical units (packs × units-per-pack).
      quantity: it.quantity * pack,
      store: storeName,
    };
  });
}

/**
 * Fire the order rows to the Apps Script Web App. Fire-and-forget, no-cors
 * (Apps Script can't return CORS headers for arbitrary origins), never throws.
 */
export function syncOrderToSheet(o: SheetOrderInput): void {
  if (!WEBHOOK_URL) return; // not configured → silent no-op
  try {
    const rows = buildSheetRows(o);
    void fetch(WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // simple request → no CORS preflight
      body: JSON.stringify({ rows }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* never break checkout */
  }
}
