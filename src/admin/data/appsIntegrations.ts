/**
 * Native "Apps" integrations — credential rows for direct server-to-server
 * order fulfillment (e.g. COD in Africa), one per (app_slug, seller_tag).
 *
 * The admin UI reads/writes these via the anon key (same model as the existing
 * `integrations` table). The actual API secret is only ever USED server-side by
 * /api/cod-sync (service-role) — it is never sent to the carrier from the
 * browser.
 *
 * Every call degrades gracefully if migration 0014 hasn't been applied yet
 * (missing table → empty list / silent no-op) so the admin never hard-fails.
 */
import { supabase } from '../../lib/supabase';

/** Native app slug (a carrier slug from src/lib/carriers.ts). */
export type AppSlug = string;

export interface AppCredential {
  id: string;
  app_slug: AppSlug | string;
  seller_tag: string;
  api_key: string;
  api_secret: string;
  is_active: boolean;
  created_at: string;
}

/** A missing table (migration 0014 not applied) — report it but never throw. */
function isMissingTable(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const msg = err.message ?? '';
  return err.code === '42P01' || /apps_integrations/i.test(msg) && /(does not exist|not find)/i.test(msg);
}

/** All credential rows for an app (every seller_tag), newest first. */
export async function fetchAppCredentials(appSlug: AppSlug): Promise<AppCredential[]> {
  const { data, error } = await supabase
    .from('apps_integrations')
    .select('*')
    .eq('app_slug', appSlug)
    .order('created_at', { ascending: false });
  if (error) {
    if (!isMissingTable(error)) console.error('[appsIntegrations] fetch', error);
    return [];
  }
  return (data ?? []) as AppCredential[];
}

/** The single active credential for a given app + seller_tag (or null). */
export async function fetchAppCredential(appSlug: AppSlug, sellerTag: string): Promise<AppCredential | null> {
  const { data, error } = await supabase
    .from('apps_integrations')
    .select('*')
    .eq('app_slug', appSlug)
    .eq('seller_tag', sellerTag)
    .eq('is_active', true)
    .maybeSingle();
  if (error) {
    if (!isMissingTable(error)) console.error('[appsIntegrations] fetchOne', error);
    return null;
  }
  return (data as AppCredential) ?? null;
}

/** Insert or update a credential (unique on app_slug + seller_tag). */
export async function upsertAppCredential(input: {
  app_slug: AppSlug;
  seller_tag: string;
  api_key: string;
  api_secret: string;
  is_active: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('apps_integrations')
    .upsert(
      {
        app_slug: input.app_slug,
        seller_tag: input.seller_tag.trim(),
        api_key: input.api_key.trim(),
        api_secret: input.api_secret.trim(),
        is_active: input.is_active,
      },
      { onConflict: 'app_slug,seller_tag' },
    );
  if (error) {
    console.error('[appsIntegrations] upsert', error);
    return { ok: false, error: isMissingTable(error) ? 'TABLE_MISSING' : error.message };
  }
  return { ok: true };
}

/** Flip a credential's active flag. */
export async function setAppCredentialActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase.from('apps_integrations').update({ is_active: isActive }).eq('id', id);
  if (error) console.error('[appsIntegrations] setActive', error);
}

export async function deleteAppCredential(id: string): Promise<void> {
  const { error } = await supabase.from('apps_integrations').delete().eq('id', id);
  if (error) console.error('[appsIntegrations] delete', error);
}

// ── Per-carrier Google-Sheet webhook URL (stored on store_config, no secrets) ──
export async function fetchCarrierWebhook(slug: string): Promise<string> {
  const { data, error } = await supabase.from('store_config').select('carrier_webhooks').maybeSingle();
  if (error) { console.error('[appsIntegrations] fetchCarrierWebhook', error); return ''; }
  const map = (data?.carrier_webhooks && typeof data.carrier_webhooks === 'object') ? data.carrier_webhooks as Record<string, string> : {};
  return map[slug] ?? '';
}

export async function saveCarrierWebhook(slug: string, url: string): Promise<{ ok: boolean; error?: string }> {
  const { data } = await supabase.from('store_config').select('id, carrier_webhooks').maybeSingle();
  const map: Record<string, string> = (data?.carrier_webhooks && typeof data.carrier_webhooks === 'object')
    ? { ...(data.carrier_webhooks as Record<string, string>) } : {};
  if (url.trim()) map[slug] = url.trim(); else delete map[slug];
  const { error } = await supabase.from('store_config').upsert({ id: data?.id ?? 1, carrier_webhooks: map }, { onConflict: 'id' });
  if (error) {
    console.error('[appsIntegrations] saveCarrierWebhook', error);
    return { ok: false, error: isMissingTable(error) ? 'TABLE_MISSING' : error.message };
  }
  return { ok: true };
}

export interface CarrierSyncLog {
  id: string;
  order_id: string;
  provider: string;
  seller_tag: string;
  outcome: string;        // 'sent' | 'skipped' | 'error'
  http_status: number | null;
  reason: string | null;
  response: string | null;
  is_test: boolean;
  created_at: string;
}

/** Recent sync attempts for a carrier (audit log, migration 0016). */
export async function fetchRecentSyncLogs(provider: string, limit = 8): Promise<CarrierSyncLog[]> {
  const { data, error } = await supabase
    .from('carrier_sync_logs')
    .select('*')
    .eq('provider', provider)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    if (!isMissingTable(error)) console.error('[appsIntegrations] syncLogs', error);
    return [];
  }
  return (data ?? []) as CarrierSyncLog[];
}

/** Set of app_slugs that have at least one active, fully-filled credential.
 *  Drives the "Active" badges on the Apps hub. Empty on a missing table. */
export async function fetchActiveAppSlugs(): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('apps_integrations')
    .select('app_slug, api_key, is_active')
    .eq('is_active', true);
  if (error) {
    if (!isMissingTable(error)) console.error('[appsIntegrations] activeSlugs', error);
    return new Set();
  }
  const set = new Set<string>();
  for (const r of (data ?? []) as { app_slug: string; api_key: string }[]) {
    if (r.api_key && r.api_key.trim()) set.add(r.app_slug);
  }
  return set;
}
