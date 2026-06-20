/**
 * Countries for the product "Market" selector. `code` is the ISO-3166 alpha-2
 * written into the order's COUNTRY CODE column (what the carrier expects).
 * Kept aligned with the dialing-code map in sheetSync.ts.
 *
 * `COUNTRIES` below stays as our curated French names for the core African
 * markets; `allCountries()` layers those over the full world list so every
 * market/country picker in the admin can offer every country with search.
 */
import { worldCountries } from './worldCountries';

export interface Country {
  code: string;
  name: string;
  flag: string;
}

export const COUNTRIES: Country[] = [
  { code: 'GA', name: 'Gabon', flag: '🇬🇦' },
  { code: 'CI', name: "Côte d'Ivoire", flag: '🇨🇮' },
  { code: 'SN', name: 'Sénégal', flag: '🇸🇳' },
  { code: 'CM', name: 'Cameroun', flag: '🇨🇲' },
  { code: 'ML', name: 'Mali', flag: '🇲🇱' },
  { code: 'BF', name: 'Burkina Faso', flag: '🇧🇫' },
  { code: 'BJ', name: 'Bénin', flag: '🇧🇯' },
  { code: 'TG', name: 'Togo', flag: '🇹🇬' },
  { code: 'NE', name: 'Niger', flag: '🇳🇪' },
  { code: 'GN', name: 'Guinée', flag: '🇬🇳' },
  { code: 'CG', name: 'Congo', flag: '🇨🇬' },
  { code: 'CD', name: 'RD Congo', flag: '🇨🇩' },
  { code: 'TD', name: 'Tchad', flag: '🇹🇩' },
  { code: 'CF', name: 'Centrafrique', flag: '🇨🇫' },
  { code: 'GQ', name: 'Guinée équatoriale', flag: '🇬🇶' },
  { code: 'GW', name: 'Guinée-Bissau', flag: '🇬🇼' },
  { code: 'MR', name: 'Mauritanie', flag: '🇲🇷' },
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
  { code: 'GH', name: 'Ghana', flag: '🇬🇭' },
  { code: 'MA', name: 'Maroc', flag: '🇲🇦' },
  { code: 'DZ', name: 'Algérie', flag: '🇩🇿' },
  { code: 'TN', name: 'Tunisie', flag: '🇹🇳' },
];

const CURATED_BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

let allCache: Country[] | null = null;
let allByCode: Map<string, Country> | null = null;

function buildAll(): void {
  const world = worldCountries();
  const seen = new Set(world.map((c) => c.code));
  // Prefer our curated French names (RD Congo, Côte d'Ivoire…) where we have
  // one; fall back to the Intl-derived world name for every other country.
  const merged: Country[] = world.map(
    (w) => CURATED_BY_CODE.get(w.code) ?? { code: w.code, name: w.name, flag: w.flag },
  );
  // Safety net: keep any curated country the Intl world list happens to miss.
  for (const c of COUNTRIES) if (!seen.has(c.code)) merged.push(c);
  merged.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  allCache = merged;
  allByCode = new Map(merged.map((c) => [c.code, c]));
}

/**
 * Every country in the world as {code, name, flag} — the full Intl-derived
 * world list with our curated French names layered on top, sorted in French.
 * Shared by every admin market/country picker (Products, Statistics, filters,
 * Markets) so they all offer the same searchable, worldwide list.
 */
export function allCountries(): Country[] {
  if (!allCache) buildAll();
  return allCache!;
}

/** Lookup a country (curated or world) by its ISO 3166-1 alpha-2 code. */
export function countryByCode(code: string | null | undefined): Country | undefined {
  if (!code) return undefined;
  if (!allByCode) buildAll();
  return allByCode!.get(code.toUpperCase());
}
