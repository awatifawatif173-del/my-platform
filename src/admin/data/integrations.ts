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
  /** Multiple pixels (one per ad account). Fans Lead+Purchase out to all. */
  pixels?: PixelEntry[];
}

/** A single pixel/ad-account: its ID + (optional) Conversions API token. */
export interface PixelEntry {
  /** Pixel ID injected on the storefront. For Google Ads this is the
   *  Conversion ID, e.g. `AW-123456789`. */
  id: string;
  /** Conversions API access token (optional — server-side tracking). */
  token?: string;
  /** Ad-account name / note, for the admin only. */
  label?: string;
  /** Off pixels are kept but not injected. Default on. */
  enabled?: boolean;
  /** Google Ads only — conversion label for the Purchase action (the part
   *  after the slash in `send_to: AW-123/<purchaseLabel>`). Without it, Google
   *  only gets remarketing/page-views, not a counted conversion. */
  purchaseLabel?: string;
  /** Google Ads only — optional separate conversion label for the Lead action
   *  (order-form submit), used by COD stores that track leads, not purchases. */
  leadLabel?: string;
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

/**
 * Normalize a pixel integration's config into a list of pixel entries,
 * migrating the legacy single `pixel_id`/`access_token` shape so older saved
 * integrations keep working.
 */
export function pixelEntries(config: IntegrationConfig): PixelEntry[] {
  if (Array.isArray(config.pixels) && config.pixels.length > 0) return config.pixels;
  if (config.pixel_id) {
    return [{ id: config.pixel_id, token: config.access_token, label: config.ad_account, enabled: true }];
  }
  return [];
}

/** Enabled, non-empty pixel IDs to actually inject on the storefront. */
export function activePixelIds(config: IntegrationConfig): string[] {
  return pixelEntries(config)
    .filter((p) => p.enabled !== false && !!p.id && p.id.trim() !== '')
    .map((p) => p.id.trim());
}
