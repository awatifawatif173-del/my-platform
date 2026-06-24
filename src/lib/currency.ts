/**
 * Per-country currency resolution.
 *
 * The user-facing market (set on each product) decides which currency the
 * selling price, the storefront, the checkout, and the order payload show.
 * Sub-Saharan French-speaking carriers share the CFA franc (XOF for West
 * Africa, XAF for Central Africa); the rest map to their own currency.
 *
 * Guinea uses GNF (locally displayed as "FG") — explicitly handled.
 *
 * `decimals` follows ISO 4217 except where the local convention is to show
 * round prices (CFA franc, Guinea franc, Rwandan franc).
 */

export interface Currency {
  /** ISO 4217 code. */
  code: string;
  /** Short symbol shown in the UI ("FCFA", "FG", "MAD", "$"…). */
  symbol: string;
  /** Decimal places shown by default. */
  decimals: number;
}

const CURRENCIES: Record<string, Currency> = {
  XOF: { code: 'XOF', symbol: 'FCFA', decimals: 0 }, // West Africa CFA
  XAF: { code: 'XAF', symbol: 'FCFA', decimals: 0 }, // Central Africa CFA
  GNF: { code: 'GNF', symbol: 'FG', decimals: 0 },   // Guinée — locally "FG"
  MAD: { code: 'MAD', symbol: 'MAD', decimals: 2 },
  DZD: { code: 'DZD', symbol: 'DZD', decimals: 2 },
  TND: { code: 'TND', symbol: 'TND', decimals: 3 },
  EGP: { code: 'EGP', symbol: 'EGP', decimals: 2 },
  NGN: { code: 'NGN', symbol: '₦', decimals: 2 },
  GHS: { code: 'GHS', symbol: '₵', decimals: 2 },
  KES: { code: 'KES', symbol: 'KSh', decimals: 2 },
  CDF: { code: 'CDF', symbol: 'FC', decimals: 0 },
  MRU: { code: 'MRU', symbol: 'UM', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', decimals: 2 },
  USD: { code: 'USD', symbol: '$', decimals: 0 }, // DRC runs on USD; shown as whole dollars (no cents)
  GBP: { code: 'GBP', symbol: '£', decimals: 2 },
};

/** Country → currency code map. Covers every carrier-supported market plus
 *  the world fallback so the storefront never breaks for an unknown country. */
const COUNTRY_TO_CURRENCY: Record<string, string> = {
  // West Africa CFA (XOF)
  SN: 'XOF', CI: 'XOF', ML: 'XOF', BF: 'XOF', BJ: 'XOF',
  TG: 'XOF', NE: 'XOF', GW: 'XOF',
  // Central Africa CFA (XAF)
  CM: 'XAF', CG: 'XAF', GA: 'XAF', TD: 'XAF', CF: 'XAF', GQ: 'XAF',
  // Other African currencies. RD Congo (CD) is heavily dollarized — the DRC
  // business prices and collects in USD — so CD resolves to USD ('$'), NOT the
  // Congolese franc. This also makes the order carry the correct ISO country
  // code "CD" (carriers reject the old "US" stand-in) while still showing "$".
  GN: 'GNF', NG: 'NGN', GH: 'GHS', KE: 'KES', CD: 'USD', MR: 'MRU',
  MA: 'MAD', DZ: 'DZD', TN: 'TND', EG: 'EGP',
  // Major fallbacks
  FR: 'EUR', US: 'USD', GB: 'GBP',
};

/** Default currency when nothing is set (matches the historical app behaviour). */
export const DEFAULT_CURRENCY: Currency = CURRENCIES.XOF;

/** Lookup the currency for an ISO country code. Falls back to the default. */
export function currencyForCountry(countryCode: string | undefined | null): Currency {
  if (!countryCode) return DEFAULT_CURRENCY;
  const cc = countryCode.toUpperCase();
  const code = COUNTRY_TO_CURRENCY[cc];
  if (!code) return DEFAULT_CURRENCY;
  return CURRENCIES[code] ?? DEFAULT_CURRENCY;
}

/** Lookup by raw currency code (XOF, MAD, GNF, …). */
export function currencyByCode(code: string | undefined | null): Currency {
  if (!code) return DEFAULT_CURRENCY;
  return CURRENCIES[code.toUpperCase()] ?? DEFAULT_CURRENCY;
}

/** Format a number using a currency's decimals + symbol (French locale).
 *  Pass a country code OR a currency code — both work. */
export function formatPrice(amount: number, hint?: string): string {
  const cur = hint && CURRENCIES[hint.toUpperCase()]
    ? CURRENCIES[hint.toUpperCase()]
    : currencyForCountry(hint);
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
  const cur = hint && CURRENCIES[hint.toUpperCase()]
    ? CURRENCIES[hint.toUpperCase()]
    : currencyForCountry(hint);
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
