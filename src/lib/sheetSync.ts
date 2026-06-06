/**
 * Google Sheets order sync — pushes each placed order into the merchant's
 * Google Sheet via a bound Apps Script Web App (see google-apps-script/Code.gs).
 *
 * SAFETY: completely decoupled from saving the order. Runs AFTER `insertOrder`,
 * fire-and-forget, never throws, and is a NO-OP until VITE_SHEET_WEBHOOK_URL is
 * set. It can never block or break checkout.
 *
 * The Apps Script is HEADER-DRIVEN: we send a canonical object per line and the
 * script places each value under the matching column in the sheet. Current
 * sheet layout (new carrier):
 *   ORDER ID | PRODUCT ID | CONSTUMER NAME | PHONE NUMBER | CITY/ADRESSE |
 *   Total Price | QUANTITY | STORE NAME | COUNTRY CODE
 */

const env = (import.meta as { env?: Record<string, string> }).env ?? {};
const WEBHOOK_URL = env.VITE_SHEET_WEBHOOK_URL || '';
const STORE_NAME = env.VITE_SHEET_STORE_NAME || 'Cauri Store';
const COUNTRY_CODE = env.VITE_SHEET_COUNTRY_CODE || '';

export interface SheetItem {
  /** Product SKU = carrier PRODUCT ID. */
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
  /** The single "Adresse & Ville" checkout field → CITY/ADRESSE column. */
  addressCity: string;
  items: SheetItem[];
  date?: Date;
}

/** Canonical row sent to the Apps Script (it maps these onto the sheet headers). */
export interface SheetRow {
  orderId: string;
  date: string;
  productId: string;
  customerName: string;
  phone: string;
  cityAddress: string;
  totalPrice: number;
  quantity: number;
  storeName: string;
  countryCode: string;
}

/** DD/MM/YYYY HH:mm:ss in a fixed timezone (only used if the sheet has a DATE column). */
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

/** Build one canonical row per order line. */
export function buildSheetRows(
  o: SheetOrderInput,
  storeName = STORE_NAME,
  countryCode = COUNTRY_CODE,
): SheetRow[] {
  const date = formatSheetDate(o.date ?? new Date());
  return o.items.map((it) => {
    const pack = it.packQuantity ?? 1;
    return {
      orderId: o.orderRef,
      date,
      productId: it.sku ?? '',
      customerName: o.fullName.trim(),
      phone: o.phone.trim(),
      cityAddress: o.addressCity.trim(),
      // TOTAL the customer paid for this line (offer price × packs) — not divided.
      totalPrice: Math.round(it.unitPrice * it.quantity),
      // Number of physical units.
      quantity: it.quantity * pack,
      storeName,
      countryCode,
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
