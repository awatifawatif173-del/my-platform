import { supabase } from '../../lib/supabase';

export type IntegrationProvider =
  | 'meta_pixel'
  | 'tiktok_pixel'
  | 'snapchat_pixel'
  | 'google_ads'
  | 'whatsapp'
  | 'google_sheets';

export interface IntegrationConfig {
  pixel_id?: string;
  access_token?: string;
  ad_account?: string;
  event_type?: 'Lead' | 'Purchase' | 'AddToCart' | 'ViewContent' | 'CompleteRegistration';
  markets?: string[];     // ISO codes restricting where this fires
  api_key?: string;
  phone_number?: string;
  spreadsheet_id?: string;
}

export interface Integration {
  id: string;
  provider: IntegrationProvider;
  config: IntegrationConfig;
  enabled: boolean;
  updated_at: string;
}

export async function fetchIntegrations(): Promise<Integration[]> {
  const { data, error } = await supabase.from('integrations').select('*');
  if (error) { console.error('[integrations] fetch', error); return []; }
  return (data ?? []) as Integration[];
}

export async function fetchIntegration(provider: IntegrationProvider): Promise<Integration | null> {
  const { data, error } = await supabase
    .from('integrations')
    .select('*')
    .eq('provider', provider)
    .maybeSingle();
  if (error) { console.error('[integrations] fetchOne', error); return null; }
  return (data as Integration) ?? null;
}

/** Upsert by provider (provider is the unique key). */
export async function saveIntegration(
  provider: IntegrationProvider,
  config: IntegrationConfig,
  enabled: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('integrations')
    .upsert({ provider, config, enabled, updated_at: new Date().toISOString() }, { onConflict: 'provider' });
  if (error) console.error('[integrations] save', error);
}

export async function deleteIntegration(provider: IntegrationProvider): Promise<void> {
  const { error } = await supabase.from('integrations').delete().eq('provider', provider);
  if (error) console.error('[integrations] delete', error);
}

/** Public storefront read — only enabled integrations. */
export async function fetchEnabledIntegrations(): Promise<Integration[]> {
  const { data, error } = await supabase
    .from('integrations')
    .select('*')
    .eq('enabled', true);
  if (error) { console.error('[integrations] fetchEnabled', error); return []; }
  return (data ?? []) as Integration[];
}
