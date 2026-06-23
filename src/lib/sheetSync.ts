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

/**
 * Per-carrier Google-Sheet Web App URLs, so each carrier's orders land in ITS
 * OWN sheet (COD in Africa → COD sheet, ML Ship → ML Ship sheet, …). Populated
 * at runtime from store_config.carrier_webhooks (set in the admin), with the
 * build-time VITE_SHEET_WEBHOOK_URL as the default fallback.
 */
let carrierWebhooks: Record<string, string> = {};
export function setCarrierWebhooks(map: Record<string, string> | null | undefined): void {
  carrierWebhooks = map && typeof map === 'object' ? map : {};
}
/** Resolve the destination sheet for a carrier slug. */
function webhookForCarrier(carrier: string | undefined): string {
  const key = (carrier || '').trim().toLowerCase();
  return (key && carrierWebhooks[key]?.trim())
    || carrierWebhooks['default']?.trim()
    || WEBHOOK_URL;
}

export interface SheetItem {
  /** Product SKU = carrier PRODUCT ID. */
  sku?: string;
  /** ISO country code set on the product (primary source for COUNTRY CODE). */
  country?: string;
  /** Seller account set on the product (which carrier account fulfils it). */
  seller?: string;
  /** Carrier slug (cod_in_africa, ml_ship_africa, codpay…) → routes the forward. */
  carrier?: string;
  /** Chosen color label (e.g. "Blanc" / "Noir") → COLOR column. */
  color?: string;
  /** Chosen size (e.g. "M") → SIZE column. */
  size?: string;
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
  /** ISO 4217 code of the market currency (XOF/XAF/GNF/MAD…). */
  currency?: string;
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
  /** Seller account that fulfils this line (carrier account id). Default 'us'. */
  seller: string;
  /** Carrier slug that routes the forward in the Apps Script relay. */
  carrier: string;
  /** Chosen color label for this line (empty when the product has no colors). */
  color: string;
  /** Chosen size for this line (empty when the product has no sizes). */
  size: string;
  /** ISO 4217 code of the market currency (empty if not set). */
  currency: string;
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

/**
 * International dialing code → ISO-3166 alpha-2, for the COUNTRY CODE column.
 * Derived from the customer's phone prefix. Extend freely as new markets open.
 */
const DIAL_TO_ISO: Record<string, string> = {
  '212': 'MA', // Maroc
  '225': 'CI', // Côte d'Ivoire
  '241': 'GA', // Gabon
  '221': 'SN', // Sénégal
  '224': 'GN', // Guinée
  '223': 'ML', // Mali
  '226': 'BF', // Burkina Faso
  '229': 'BJ', // Bénin
  '228': 'TG', // Togo
  '227': 'NE', // Niger
  '237': 'CM', // Cameroun
  '242': 'CG', // Congo
  '243': 'CD', // RD Congo
  '235': 'TD', // Tchad
  '236': 'CF', // Centrafrique
  '240': 'GQ', // Guinée équatoriale
  '245': 'GW', // Guinée-Bissau
  '234': 'NG', // Nigeria
  '233': 'GH', // Ghana
  '213': 'DZ', // Algérie
  '216': 'TN', // Tunisie
  '220': 'GM', // Gambie
  '222': 'MR', // Mauritanie
  '231': 'LR', // Liberia
  '232': 'SL', // Sierra Leone
  '238': 'CV', // Cap-Vert
  '239': 'ST', // Sao Tomé
};

/**
 * Detect the ISO country code from a phone number's international prefix.
 * Works when the number carries the country code (e.g. "+225 …", "00225 …",
 * "225 …"). Local numbers (starting with 0, no country code) return '' so the
 * caller can fall back to the configured default.
 */
export function countryCodeFromPhone(phone: string): string {
  let p = (phone || '').replace(/[^\d+]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  else if (p.startsWith('00')) p = p.slice(2);
  // African / Maghreb codes are 3 digits; check the first 3.
  const pre3 = p.slice(0, 3);
  return DIAL_TO_ISO[pre3] ?? '';
}

/** Merge the single "Adresse & Ville" field into "address - city" form. */
function joinCityAddress(addressCity: string): string {
  return addressCity.split(',').map((s) => s.trim()).filter(Boolean).join(' - ');
}

/** Build one canonical row per order line. */
export function buildSheetRows(
  o: SheetOrderInput,
  storeName = STORE_NAME,
  countryCode = COUNTRY_CODE,
): SheetRow[] {
  const date = formatSheetDate(o.date ?? new Date());
  const cityAddress = joinCityAddress(o.addressCity);
  const phoneCountry = countryCodeFromPhone(o.phone);
  return o.items.map((it) => {
    const pack = it.packQuantity ?? 1;
    return {
      orderId: o.orderRef,
      date,
      productId: it.sku ?? '',
      customerName: o.fullName.trim(),
      phone: o.phone.trim(),
      cityAddress,
      // TOTAL the customer paid for this line (offer price × packs) — not divided.
      totalPrice: Math.round(it.unitPrice * it.quantity),
      // Number of physical units.
      quantity: it.quantity * pack,
      storeName,
      // Priority: the product's market → phone prefix → configured default.
      countryCode: it.country || phoneCountry || countryCode,
      // Seller account set on the product (defaults to the primary account).
      seller: it.seller || 'us',
      // Carrier the order is forwarded to (defaults to COD in Africa).
      carrier: it.carrier || 'cod_in_africa',
      // Chosen variant — lets the merchant see/aggregate orders per color & size.
      color: it.color ?? '',
      size: it.size ?? '',
      // Market currency (ISO 4217). Lets the merchant aggregate revenue per
      // currency on the same sheet across multi-country stores.
      currency: o.currency ?? '',
    };
  });
}

/**
 * Fire the order rows to the Apps Script Web App. Fire-and-forget, no-cors
 * (Apps Script can't return CORS headers for arbitrary origins), never throws.
 */
export function syncOrderToSheet(o: SheetOrderInput): void {
  // Route to the carrier's OWN sheet (falls back to the default webhook).
  const url = webhookForCarrier(o.items[0]?.carrier);
  if (!url) return; // not configured → silent no-op
  try {
    const rows = buildSheetRows(o);
    void fetch(url, {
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
