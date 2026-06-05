/**
 * COD Network ("COD in Africa") — order payload mapping.
 *
 * Pure, dependency-free, side-effect-free. Lives here so it can be unit-tested
 * AND imported by the serverless forwarder (`/api/shipping/...`) without pulling
 * any browser or node-only code. NO secrets in this file.
 *
 * ── Source of truth ─────────────────────────────────────────────────────────
 * Carrier docs: https://developer.cod.network/  (base URL https://api.cod.network/v1)
 * Required record (from the merchant's official template "ORDERS_OF_TEST.csv"):
 *   ORDER ID, DATE, PRODUCT ID, CUSTOMER NAME, PHONE NUMBER, ADRESSE, CITY,
 *   UNIT PRICE, QUANTITY, STORE
 *   e.g.  CAURI-UTORDMOIUGV, 05/06/2026 13:42:07, COD20803, Constant,
 *         077173218, Zeng Libreville, Libreville, 28900, 2, Cauri Store
 *
 * CONFIRMED COD Network order fields (from docs): customer_name, customer_phone,
 *   customer_address, customer_city, customer_area, customer_country,
 *   products[] = { name, sku, price, quantity }.
 * PENDING confirmation (exact key names): the order reference, the store, the
 *   date — and the auth scheme (single Bearer token vs key+secret). Those are
 *   isolated below and trivial to finalize once the merchant pastes the exact
 *   "Create Order" request from the COD Network dashboard / Postman.
 * ────────────────────────────────────────────────────────────────────────────
 */

export interface CodLineItem {
  /** Product display name. */
  name: string;
  /** COD Network "PRODUCT ID" — stored in our product `sku` field. */
  sku: string;
  /** Price for ONE single unit, integer, no thousands separators. */
  unitPrice: number;
  /** Number of single units. */
  quantity: number;
}

export interface CodOrderInput {
  /** Our store order reference, e.g. "CAURI-UTORDMOIUGV" → ORDER ID. */
  reference: string;
  /** ISO timestamp of the order; formatted to DD/MM/YYYY HH:mm:ss for DATE. */
  isoDate: string;
  customerName: string;
  customerPhone: string;
  /** Full delivery address → ADRESSE. */
  address: string;
  /** City → CITY. */
  city: string;
  /** ISO-3166 country (e.g. "GA" for Gabon), optional. */
  country?: string;
  /** Store label → STORE, e.g. "Cauri Store". */
  store: string;
  /** IANA timezone for the DATE column (e.g. "Africa/Libreville"). Default UTC. */
  timeZone?: string;
  items: CodLineItem[];
}

/** The JSON body POSTed to COD Network's create-order endpoint. */
export interface CodOrderPayload {
  reference: string;
  date: string;
  store: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_city: string;
  customer_country?: string;
  products: { name: string; sku: string; price: number; quantity: number }[];
}

/**
 * Format an ISO timestamp as the carrier's "DATE" column expects:
 * DD/MM/YYYY HH:mm:ss  (e.g. "05/06/2026 13:42:07").
 *
 * Uses Intl with an explicit timeZone so the output is deterministic and
 * independent of the server's local timezone (the storefront sits in West/
 * Central Africa; the serverless host runs UTC).
 */
export function formatCodDate(iso: string, timeZone = 'UTC'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  let hh = get('hour');
  if (hh === '24') hh = '00'; // some runtimes emit 24 for midnight
  return `${get('day')}/${get('month')}/${get('year')} ${hh}:${get('minute')}:${get('second')}`;
}

/**
 * Force a clean integer with NO thousands separator / decimals.
 * The carrier rejects values like "28,900" — it must be "28900".
 */
export function toPlainAmount(n: number): number {
  return Math.round(Number(n) || 0);
}

/** Build the COD Network create-order JSON body from a normalized order. */
export function buildCodOrderPayload(input: CodOrderInput): CodOrderPayload {
  return {
    reference: input.reference,
    date: formatCodDate(input.isoDate, input.timeZone),
    store: input.store,
    customer_name: input.customerName.trim(),
    customer_phone: input.customerPhone.trim(),
    customer_address: input.address.trim(),
    customer_city: input.city.trim(),
    ...(input.country ? { customer_country: input.country } : {}),
    products: input.items.map((it) => ({
      name: it.name.trim(),
      sku: it.sku.trim(),
      price: toPlainAmount(it.unitPrice),
      quantity: Math.max(1, Math.round(it.quantity)),
    })),
  };
}

/**
 * Derive the per-single-unit price from a line's total and quantity.
 * Our checkout stores pack offers (e.g. "2 units = 57 800"), so the carrier's
 * UNIT PRICE = lineTotal / quantity  (57 800 / 2 = 28 900).
 */
export function perUnitPrice(lineTotal: number, quantity: number): number {
  const q = Math.max(1, Math.round(quantity));
  return Math.round((Number(lineTotal) || 0) / q);
}
