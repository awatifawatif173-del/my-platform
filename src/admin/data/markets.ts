import { supabase } from '../../lib/supabase';

export interface Market {
  country_code: string;
  country_name: string;
  flag_emoji: string;
  enabled: boolean;
}

/**
 * Sentinel country_code used to mean "open to the whole world".
 * Kept to 2 chars so it satisfies any char(2)/varchar(2) constraint on the
 * markets table, and 'WW' is an *unassigned* ISO 3166-1 alpha-2 code, so it
 * can never collide with a real visitor country.
 */
export const WORLDWIDE_CODE = 'WW';

/**
 * Any of these, if present & enabled in the markets table, opens the store to
 * everyone. We write WORLDWIDE_CODE but accept common aliases on read so the
 * feature keeps working even if the row was created differently.
 */
const WORLDWIDE_ALIASES = new Set(['WW', 'ALL', '*', 'WORLDWIDE', 'GLOBAL', 'WORLD']);

export function isWorldwideCode(code: string | null | undefined): boolean {
  return WORLDWIDE_ALIASES.has((code ?? '').toUpperCase().trim());
}

/** True when an enabled "worldwide" sentinel row exists in the given list. */
export function isWorldwideEnabled(markets: Market[]): boolean {
  return markets.some((m) => m.enabled && isWorldwideCode(m.country_code));
}

export async function fetchMarkets(): Promise<Market[]> {
  const { data, error } = await supabase
    .from('markets')
    .select('*')
    .order('country_name', { ascending: true });
  if (error) { console.error('[markets] fetch', error); return []; }
  return (data ?? []) as Market[];
}

export async function fetchEnabledMarkets(): Promise<Market[]> {
  const { data, error } = await supabase
    .from('markets')
    .select('*')
    .eq('enabled', true)
    .order('country_name', { ascending: true });
  if (error) { console.error('[markets] fetchEnabled', error); return []; }
  return (data ?? []) as Market[];
}

export async function setMarketEnabled(
  countryCode: string,
  enabled: boolean,
  info?: { country_name?: string; flag_emoji?: string },
): Promise<void> {
  const { error } = await supabase
    .from('markets')
    .upsert(
      {
        country_code: countryCode,
        country_name: info?.country_name ?? countryCode,
        flag_emoji: info?.flag_emoji ?? '',
        enabled,
      },
      { onConflict: 'country_code' },
    );
  if (error) console.error('[markets] setEnabled', error);
}

export async function addMarket(m: { country_code: string; country_name: string; flag_emoji: string; enabled?: boolean }): Promise<void> {
  const { error } = await supabase.from('markets').insert({
    country_code: m.country_code,
    country_name: m.country_name,
    flag_emoji: m.flag_emoji,
    enabled: m.enabled ?? true,
  });
  if (error) console.error('[markets] add', error);
}

/**
 * Toggle "open to the whole world" mode. When enabled, the storefront skips all
 * geo-blocking (edge middleware + client) and lets every visitor in — even
 * behind a VPN, since no country check runs at all.
 */
export async function setWorldwide(enabled: boolean): Promise<void> {
  await setMarketEnabled(WORLDWIDE_CODE, enabled, {
    country_name: 'Worldwide — open to everyone',
    flag_emoji: '🌍',
  });
}
