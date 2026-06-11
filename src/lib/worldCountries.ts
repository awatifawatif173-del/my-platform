/**
 * Full world country list for the Ads targeting picker.
 *
 * We keep only ISO-3166 alpha-2 codes here and resolve the display name (in
 * French) via Intl.DisplayNames and the flag via flagEmoji — so we get ~195
 * countries without hand-maintaining names/flags. (The carrier-scoped product
 * "Market" list stays in countries.ts; this is a separate, world-wide list.)
 */
import { flagEmoji } from './flags';

export const WORLD_COUNTRY_CODES: string[] = (
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT ' +
  'BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC ' +
  'EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ' +
  'ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI ' +
  'LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ ' +
  'NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PT PW PY QA RO RS RU RW SA ' +
  'SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO ' +
  'TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW'
).split(' ');

// Intl.DisplayNames isn't in the TS lib target here; reference it untyped.
const DisplayNamesCtor: { new (locales: string[], opts: { type: string }): { of(code: string): string | undefined } } | undefined =
  (Intl as unknown as { DisplayNames?: typeof DisplayNamesCtor }).DisplayNames;

let regionNames: { of(code: string): string | undefined } | null | undefined;
function getRegionNames() {
  if (regionNames !== undefined) return regionNames;
  try {
    regionNames = DisplayNamesCtor ? new DisplayNamesCtor(['fr'], { type: 'region' }) : null;
  } catch {
    regionNames = null;
  }
  return regionNames;
}

/** Localized (French) country name for an ISO alpha-2 code, with a safe fallback. */
export function countryDisplayName(code: string): string {
  if (!code) return '';
  const cc = code.toUpperCase();
  try {
    return getRegionNames()?.of(cc) ?? cc;
  } catch {
    return cc;
  }
}

export interface WorldCountry { code: string; name: string; flag: string; }

let cache: WorldCountry[] | null = null;
/** All world countries as {code, name, flag}, named + sorted in French. */
export function worldCountries(): WorldCountry[] {
  if (cache) return cache;
  cache = WORLD_COUNTRY_CODES
    .map((code) => ({ code, name: countryDisplayName(code), flag: flagEmoji(code) }))
    .filter((c) => c.name && c.name !== c.code) // drop any code Intl can't name
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return cache;
}
