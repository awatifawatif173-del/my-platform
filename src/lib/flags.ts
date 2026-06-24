/**
 * ISO 3166-1 alpha-2 country code → flag emoji + name (FR).
 * Pulled from Unicode flag sequence: each letter → regional indicator.
 */
export function flagEmoji(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) return '🌍';
  const cc = countryCode.toUpperCase();
  return String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0)));
}

// City/market name → ISO country code (best-effort heuristic for the
// most common Moroccan / West-African cities the storefront serves).
const CITY_TO_COUNTRY: Record<string, string> = {
  // Morocco
  casablanca: 'MA', rabat: 'MA', marrakech: 'MA', marrakesh: 'MA',
  tanger: 'MA', tangier: 'MA', fes: 'MA', 'fès': 'MA', agadir: 'MA',
  oujda: 'MA', tetouan: 'MA', 'tétouan': 'MA', meknes: 'MA', 'meknès': 'MA',
  // Senegal
  dakar: 'SN', thies: 'SN', 'thiès': 'SN',
  // Côte d'Ivoire
  abidjan: 'CI', yamoussoukro: 'CI',
  // Algeria
  alger: 'DZ', algiers: 'DZ', oran: 'DZ',
  // Tunisia
  tunis: 'TN',
  // Cameroon
  yaounde: 'CM', 'yaoundé': 'CM', douala: 'CM',
  // Mali
  bamako: 'ML',
  // Burkina Faso
  ouagadougou: 'BF',
  // Niger
  niamey: 'NE',
  // Benin
  cotonou: 'BJ', 'porto-novo': 'BJ',
  // Togo
  lome: 'TG', 'lomé': 'TG',
  // Gabon
  libreville: 'GA',
  // RD Congo (DRC) — dollarized market
  kinshasa: 'CD', lubumbashi: 'CD', goma: 'CD', bukavu: 'CD',
  kisangani: 'CD', mbujimayi: 'CD', 'mbuji-mayi': 'CD', kananga: 'CD', matadi: 'CD',
  // Nigeria
  lagos: 'NG', abuja: 'NG',
  // Kenya
  nairobi: 'KE',
  // Egypt
  cairo: 'EG',
  // France (default fallback for francophones if explicit)
  paris: 'FR',
  london: 'GB',
};

export function countryFromMarket(market: string): string {
  if (!market) return 'MA';
  const last = market.split(',').pop()?.trim().toLowerCase() ?? market.toLowerCase();
  return CITY_TO_COUNTRY[last] ?? 'MA';
}

/**
 * Country codes we can actually filter orders by server-side (i.e. countries
 * that have at least one city in the city→country map). Used to build the
 * Orders country-filter dropdown.
 */
export function filterableMarketCountries(): string[] {
  return [...new Set(Object.values(CITY_TO_COUNTRY))];
}

/**
 * Lowercased city names that map to a given country code — passed to the
 * `search_orders` RPC so the country filter runs as a server-side
 * `lower(market) = any(...)` match instead of a client-side scan.
 */
export function marketsForCountry(countryCode: string): string[] {
  const cc = countryCode.toUpperCase();
  return Object.entries(CITY_TO_COUNTRY)
    .filter(([, code]) => code === cc)
    .map(([city]) => city.toLowerCase());
}

export const COUNTRY_NAMES_FR: Record<string, string> = {
  MA: 'Maroc', SN: 'Sénégal', CI: "Côte d'Ivoire", FR: 'France',
  DZ: 'Algérie', TN: 'Tunisie', CM: 'Cameroun', ML: 'Mali',
  BF: 'Burkina Faso', NE: 'Niger', BJ: 'Bénin', TG: 'Togo',
  GA: 'Gabon', NG: 'Nigeria', KE: 'Kenya', EG: 'Égypte',
  CD: 'RD Congo', CG: 'Congo', GN: 'Guinée', MR: 'Mauritanie',
  GB: 'Royaume-Uni', US: 'États-Unis',
};
