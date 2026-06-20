/**
 * Per-country currency resolution.
 *
 * The user-facing market (set on each product) decides which currency the
 * selling price, the storefront, the checkout, and the order payload show.
 * Sub-Saharan French-speaking carriers share the CFA franc (XOF for West
 * Africa, XAF for Central Africa); every other country maps to its own
 * official currency so picking any market in the world resolves the right one.
 *
 * Guinea uses GNF (locally displayed as "FG") and DR Congo uses CDF ("FC") —
 * explicitly handled. Currencies we don't curate a symbol for fall back to the
 * ISO 4217 code itself as the symbol, so the app never breaks on an exotic
 * market.
 *
 * `decimals` follows the local convention: zero for the franc-family and other
 * round-price currencies, three for the Gulf/Maghreb dinars, two otherwise.
 */

export interface Currency {
  /** ISO 4217 code. */
  code: string;
  /** Short symbol shown in the UI ("FCFA", "FG", "MAD", "$"…). */
  symbol: string;
  /** Decimal places shown by default. */
  decimals: number;
}

/** Currencies we curate a nice symbol for. Everything else is synthesized
 *  from the ISO 4217 code (symbol = code) via {@link makeCurrency}. */
const CURRENCIES: Record<string, Currency> = {
  XOF: { code: 'XOF', symbol: 'FCFA', decimals: 0 }, // West Africa CFA
  XAF: { code: 'XAF', symbol: 'FCFA', decimals: 0 }, // Central Africa CFA
  GNF: { code: 'GNF', symbol: 'FG', decimals: 0 },   // Guinée — locally "FG"
  CDF: { code: 'CDF', symbol: 'FC', decimals: 0 },   // RD Congo — locally "FC"
  MAD: { code: 'MAD', symbol: 'MAD', decimals: 2 },
  DZD: { code: 'DZD', symbol: 'DZD', decimals: 2 },
  TND: { code: 'TND', symbol: 'TND', decimals: 3 },
  EGP: { code: 'EGP', symbol: 'EGP', decimals: 2 },
  NGN: { code: 'NGN', symbol: '₦', decimals: 2 },
  GHS: { code: 'GHS', symbol: '₵', decimals: 2 },
  KES: { code: 'KES', symbol: 'KSh', decimals: 2 },
  TZS: { code: 'TZS', symbol: 'TSh', decimals: 0 },
  UGX: { code: 'UGX', symbol: 'USh', decimals: 0 },
  RWF: { code: 'RWF', symbol: 'FRw', decimals: 0 },
  ZAR: { code: 'ZAR', symbol: 'R', decimals: 2 },
  ETB: { code: 'ETB', symbol: 'Br', decimals: 2 },
  MRU: { code: 'MRU', symbol: 'UM', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', decimals: 2 },
  USD: { code: 'USD', symbol: '$', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', decimals: 2 },
  CNY: { code: 'CNY', symbol: '¥', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', decimals: 0 },
  INR: { code: 'INR', symbol: '₹', decimals: 2 },
  SAR: { code: 'SAR', symbol: 'SAR', decimals: 2 },
  AED: { code: 'AED', symbol: 'AED', decimals: 2 },
};

/** ISO 4217 codes that show no decimals by local convention. */
const ZERO_DECIMAL = new Set([
  'XOF', 'XAF', 'XPF', 'GNF', 'CDF', 'BIF', 'CLP', 'DJF', 'ISK', 'JPY',
  'KMF', 'KRW', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'MGA', 'KPW', 'TZS',
]);
/** ISO 4217 codes that show three decimals (Gulf / Maghreb dinars). */
const THREE_DECIMAL = new Set(['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND']);

function decimalsFor(code: string): number {
  if (ZERO_DECIMAL.has(code)) return 0;
  if (THREE_DECIMAL.has(code)) return 3;
  return 2;
}

/**
 * Country (ISO 3166-1 alpha-2) → currency (ISO 4217). Covers every country in
 * the world so any market the user picks resolves to its official currency.
 * Dual-currency economies use the dominant circulating currency in practice
 * (Ecuador/El Salvador/Panama/Timor/Zimbabwe → USD).
 */
const COUNTRY_TO_CURRENCY: Record<string, string> = {
  // West Africa CFA (XOF)
  SN: 'XOF', CI: 'XOF', ML: 'XOF', BF: 'XOF', BJ: 'XOF', TG: 'XOF', NE: 'XOF', GW: 'XOF',
  // Central Africa CFA (XAF)
  CM: 'XAF', CG: 'XAF', GA: 'XAF', TD: 'XAF', CF: 'XAF', GQ: 'XAF',
  // Rest of Africa
  GN: 'GNF', NG: 'NGN', GH: 'GHS', KE: 'KES', CD: 'CDF', MR: 'MRU',
  MA: 'MAD', DZ: 'DZD', TN: 'TND', EG: 'EGP', TZ: 'TZS', UG: 'UGX', RW: 'RWF',
  ZA: 'ZAR', ET: 'ETB', AO: 'AOA', BI: 'BIF', BW: 'BWP', CV: 'CVE', DJ: 'DJF',
  ER: 'ERN', GM: 'GMD', KM: 'KMF', LR: 'LRD', LS: 'LSL', LY: 'LYD', MG: 'MGA',
  MW: 'MWK', MU: 'MUR', MZ: 'MZN', NA: 'NAD', SC: 'SCR', SD: 'SDG', SL: 'SLE',
  SO: 'SOS', SS: 'SSP', ST: 'STN', SZ: 'SZL', ZM: 'ZMW', ZW: 'USD',
  // Europe — Eurozone
  AD: 'EUR', AT: 'EUR', BE: 'EUR', CY: 'EUR', DE: 'EUR', EE: 'EUR', ES: 'EUR',
  FI: 'EUR', FR: 'EUR', GR: 'EUR', HR: 'EUR', IE: 'EUR', IT: 'EUR', LT: 'EUR',
  LU: 'EUR', LV: 'EUR', MC: 'EUR', ME: 'EUR', MT: 'EUR', NL: 'EUR', PT: 'EUR',
  SI: 'EUR', SK: 'EUR', SM: 'EUR', VA: 'EUR', XK: 'EUR',
  // Europe — others
  GB: 'GBP', CH: 'CHF', LI: 'CHF', NO: 'NOK', SE: 'SEK', DK: 'DKK', IS: 'ISK',
  PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON', BG: 'BGN', RS: 'RSD', BA: 'BAM',
  MK: 'MKD', AL: 'ALL', MD: 'MDL', UA: 'UAH', BY: 'BYN', RU: 'RUB', GE: 'GEL',
  AM: 'AMD', AZ: 'AZN', TR: 'TRY',
  // Middle East
  AE: 'AED', SA: 'SAR', QA: 'QAR', KW: 'KWD', BH: 'BHD', OM: 'OMR', JO: 'JOD',
  LB: 'LBP', IL: 'ILS', IQ: 'IQD', IR: 'IRR', SY: 'SYP', YE: 'YER', PS: 'ILS',
  // Asia
  CN: 'CNY', JP: 'JPY', KR: 'KRW', KP: 'KPW', IN: 'INR', PK: 'PKR', BD: 'BDT',
  LK: 'LKR', NP: 'NPR', BT: 'BTN', MV: 'MVR', AF: 'AFN', KZ: 'KZT', KG: 'KGS',
  TJ: 'TJS', TM: 'TMT', UZ: 'UZS', MN: 'MNT', TW: 'TWD', HK: 'HKD', MO: 'MOP',
  TH: 'THB', VN: 'VND', LA: 'LAK', KH: 'KHR', MM: 'MMK', MY: 'MYR', SG: 'SGD',
  ID: 'IDR', PH: 'PHP', BN: 'BND', TL: 'USD',
  // Oceania
  AU: 'AUD', NZ: 'NZD', FJ: 'FJD', PG: 'PGK', SB: 'SBD', VU: 'VUV', WS: 'WST',
  TO: 'TOP', KI: 'AUD', NR: 'AUD', TV: 'AUD', FM: 'USD', MH: 'USD', PW: 'USD',
  // Americas
  US: 'USD', CA: 'CAD', MX: 'MXN', BR: 'BRL', AR: 'ARS', CL: 'CLP', CO: 'COP',
  PE: 'PEN', VE: 'VES', UY: 'UYU', PY: 'PYG', BO: 'BOB', EC: 'USD', GY: 'GYD',
  SR: 'SRD', PA: 'USD', CR: 'CRC', NI: 'NIO', HN: 'HNL', SV: 'USD', GT: 'GTQ',
  BZ: 'BZD', CU: 'CUP', DO: 'DOP', HT: 'HTG', JM: 'JMD', BS: 'BSD', BB: 'BBD',
  TT: 'TTD', AG: 'XCD', DM: 'XCD', GD: 'XCD', KN: 'XCD', LC: 'XCD', VC: 'XCD',
};

/** Every ISO 4217 code we know about — used to tell a currency hint apart from
 *  a country hint in {@link resolveCurrency}. */
const KNOWN_CURRENCY_CODES = new Set<string>([
  ...Object.keys(CURRENCIES),
  ...Object.values(COUNTRY_TO_CURRENCY),
]);

/** Build a Currency from an ISO 4217 code, using the curated symbol when we
 *  have one and synthesizing (symbol = code) otherwise. */
function makeCurrency(code: string): Currency {
  const cc = code.toUpperCase();
  return CURRENCIES[cc] ?? { code: cc, symbol: cc, decimals: decimalsFor(cc) };
}

/** Default currency when nothing is set (matches the historical app behaviour). */
export const DEFAULT_CURRENCY: Currency = CURRENCIES.XOF;

/** Lookup the currency for an ISO country code. Falls back to the default. */
export function currencyForCountry(countryCode: string | undefined | null): Currency {
  if (!countryCode) return DEFAULT_CURRENCY;
  const code = COUNTRY_TO_CURRENCY[countryCode.toUpperCase()];
  return code ? makeCurrency(code) : DEFAULT_CURRENCY;
}

/** Lookup by raw currency code (XOF, MAD, GNF, CDF…). */
export function currencyByCode(code: string | undefined | null): Currency {
  if (!code) return DEFAULT_CURRENCY;
  return makeCurrency(code.toUpperCase());
}

/** Resolve a hint that may be EITHER a country code OR a currency code.
 *  Country codes win (so 'CD' → DR Congo → CDF, not a currency). */
function resolveCurrency(hint?: string | null): Currency {
  if (!hint) return DEFAULT_CURRENCY;
  const h = hint.toUpperCase();
  if (COUNTRY_TO_CURRENCY[h]) return makeCurrency(COUNTRY_TO_CURRENCY[h]);
  if (KNOWN_CURRENCY_CODES.has(h) || CURRENCIES[h]) return makeCurrency(h);
  return DEFAULT_CURRENCY;
}

// Intl.DisplayNames isn't in the TS lib target here; reference it untyped.
const DisplayNamesCtor: { new (locales: string[], opts: { type: string }): { of(code: string): string | undefined } } | undefined =
  (Intl as unknown as { DisplayNames?: typeof DisplayNamesCtor }).DisplayNames;

let currencyNames: { of(code: string): string | undefined } | null | undefined;
function getCurrencyNames() {
  if (currencyNames !== undefined) return currencyNames;
  try {
    currencyNames = DisplayNamesCtor ? new DisplayNamesCtor(['fr'], { type: 'currency' }) : null;
  } catch {
    currencyNames = null;
  }
  return currencyNames;
}

/** Curated French names for the markets that matter most, so they read nicely
 *  even where Intl's label is awkward. Everything else uses Intl.DisplayNames. */
const CURRENCY_NAMES_FR: Record<string, string> = {
  XOF: 'Franc CFA (BCEAO)',
  XAF: 'Franc CFA (BEAC)',
  GNF: 'Franc guinéen',
  CDF: 'Franc congolais',
  MAD: 'Dirham marocain',
  DZD: 'Dinar algérien',
  TND: 'Dinar tunisien',
  EGP: 'Livre égyptienne',
  NGN: 'Naira nigérian',
  MRU: 'Ouguiya mauritanien',
};

/** Human-readable (French) name of a currency, e.g. "Franc congolais". */
export function currencyName(currencyCode: string | undefined | null): string {
  if (!currencyCode) return '';
  const code = currencyCode.toUpperCase();
  if (CURRENCY_NAMES_FR[code]) return CURRENCY_NAMES_FR[code];
  try {
    const name = getCurrencyNames()?.of(code);
    if (name && name !== code) return name.charAt(0).toUpperCase() + name.slice(1);
  } catch { /* fall through */ }
  return code;
}

/** Format a number using a currency's decimals + symbol (French locale).
 *  Pass a country code OR a currency code — both work. */
export function formatPrice(amount: number, hint?: string): string {
  const cur = resolveCurrency(hint);
  const num = Number.isFinite(amount) ? amount : 0;
  const formatted = num.toLocaleString('fr-FR', {
    minimumFractionDigits: cur.decimals,
    maximumFractionDigits: cur.decimals,
  });
  return `${formatted} ${cur.symbol}`;
}

/** Same as formatPrice but returns the raw parts so callers can style the
 *  symbol separately (used by KPI cards and the product hero block). */
export function priceParts(amount: number, hint?: string): { value: string; symbol: string; code: string } {
  const cur = resolveCurrency(hint);
  const num = Number.isFinite(amount) ? amount : 0;
  return {
    value: num.toLocaleString('fr-FR', {
      minimumFractionDigits: cur.decimals,
      maximumFractionDigits: cur.decimals,
    }),
    symbol: cur.symbol,
    code: cur.code,
  };
}
