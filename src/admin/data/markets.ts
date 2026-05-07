import { supabase } from '../../lib/supabase';

export interface Market {
  country_code: string;
  country_name: string;
  flag_emoji: string;
  enabled: boolean;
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
