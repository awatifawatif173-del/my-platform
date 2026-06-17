/**
 * Accurate, per-browser conversion tracking.
 *
 * A persistent `visitor_id` (localStorage) identifies a browser across sessions.
 * Each product-page entry upserts one (product_id, visitor_id) row, so the same
 * visitor re-entering counts ONCE. Placing an order flips `converted` to true.
 *
 *   conversion rate = converted rows / total rows
 *
 * All writes are fire-and-forget and never throw — they can't affect the page
 * or the checkout.
 */
import { supabase } from './supabase';

const VISITOR_KEY = 'cauri_vid';

/** Stable per-browser visitor id (persists across sessions via localStorage). */
export function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID?.() ?? `v-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return `v-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/** Coarse device class from the user agent, for the devices analytics. */
export function detectDevice(): 'mobile' | 'tablet' | 'desktop' {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet';
  if (/Mobi|Android|iPhone|iPod|IEMobile|BlackBerry|Opera Mini/i.test(ua)) return 'mobile';
  return 'desktop';
}

/**
 * Classify the current visit as ad-driven vs organic.
 *
 * A visit is "ad" when the URL carries a paid-click marker — Facebook/Meta
 * (`fbclid`), TikTok (`ttclid`), Google (`gclid`), or any `utm_*` campaign
 * tag — OR when one was already captured earlier this browser session (we
 * remember it so the source sticks across the product → checkout journey).
 *
 * This is what lets the dashboard separate REAL ad traffic from people who
 * landed organically via Google search, so the conversion rate stops looking
 * artificially low. First-touch wins (a click id is remembered per session).
 */
const SOURCE_KEY = 'cauri_src_v1';
export type TrafficSource = 'ad' | 'organic';

export function getTrafficSource(): TrafficSource {
  try {
    const params = new URLSearchParams(window.location.search);
    const hasAdClick =
      params.has('fbclid') || params.has('ttclid') || params.has('gclid') ||
      params.has(' scid'.trim()) || params.has('utm_source') || params.has('utm_medium') ||
      params.has('utm_campaign') || params.has('utm_id');
    if (hasAdClick) {
      try { sessionStorage.setItem(SOURCE_KEY, 'ad'); } catch { /* ignore */ }
      return 'ad';
    }
    // Sticky for the rest of the session (SPA navigations drop the query string).
    try { if (sessionStorage.getItem(SOURCE_KEY) === 'ad') return 'ad'; } catch { /* ignore */ }
  } catch { /* SSR / no window */ }
  return 'organic';
}

// Dedupe within a single page lifecycle so re-renders (incl. React StrictMode's
// double-invoke) never spam the DB.
const recordedViews = new Set<string>();

// Persistent per-browser memory of which products THIS browser already viewed.
// Belt-and-suspenders with the (product_id, visitor_id) primary key: even if the
// PK/unique constraint hasn't been applied on the table yet, the same browser
// still records each product at most ONCE (reloads included) — so a single
// visitor is counted once, never twice.
const VIEWED_KEY = 'cauri_viewed_v1';

function alreadyViewed(productId: string): boolean {
  if (recordedViews.has(productId)) return true;
  try {
    const raw = localStorage.getItem(VIEWED_KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(arr) && arr.includes(productId);
  } catch {
    return false;
  }
}

function markViewed(productId: string): void {
  recordedViews.add(productId);
  try {
    const raw = localStorage.getItem(VIEWED_KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    if (Array.isArray(arr) && !arr.includes(productId)) {
      // Cap the list so it can't grow unbounded.
      localStorage.setItem(VIEWED_KEY, JSON.stringify([...arr, productId].slice(-1000)));
    }
  } catch {
    /* localStorage unavailable — the in-memory Set + DB PK still dedupe */
  }
}

/** A `source` column was added by migration 0013 — detect when it's missing so
 *  we can retry the write without it (view tracking must never hard-fail). */
function isMissingSourceColumn(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const msg = err.message ?? '';
  return err.code === '42703' || err.code === 'PGRST204' || /source/i.test(msg);
}

/** Record a unique product-page view (once per browser, ever). Fire-and-forget. */
export function recordProductView(productId: string | undefined | null): void {
  if (!productId || alreadyViewed(productId)) return;
  markViewed(productId);
  try {
    const base = { product_id: productId, visitor_id: getVisitorId(), device: detectDevice() };
    void supabase
      .from('product_views')
      .upsert(
        { ...base, source: getTrafficSource() },
        { onConflict: 'product_id,visitor_id', ignoreDuplicates: true },
      )
      .then((res) => {
        // Migration 0013 (source column) not applied yet → write the legacy shape.
        if (res.error && isMissingSourceColumn(res.error)) {
          void supabase
            .from('product_views')
            .upsert(base, { onConflict: 'product_id,visitor_id', ignoreDuplicates: true })
            .then(undefined, () => {});
        }
      }, () => {});
  } catch {
    /* never break the page */
  }
}

/** Mark this visitor as converted for the given product(s). Fire-and-forget. */
export function recordConversion(productIds: Array<string | undefined>): void {
  const vid = getVisitorId();
  const ids = [...new Set(productIds.filter((x): x is string => !!x))];
  for (const pid of ids) {
    try {
      void supabase
        .from('product_views')
        .upsert(
          { product_id: pid, visitor_id: vid, converted: true },
          { onConflict: 'product_id,visitor_id' },
        )
        .then(undefined, () => {});
    } catch {
      /* never break checkout */
    }
  }
}

// ──────────────────────────────────────────────────────────────
// Admin read
// ──────────────────────────────────────────────────────────────
export interface ConversionStats {
  /** Unique (product, visitor) views. */
  viewers: number;
  /** Of those, how many converted. */
  conversions: number;
  /** Percentage 0..100. */
  rate: number;
}

export interface StatsScope {
  /** Only views first seen at/after this date. */
  since?: Date;
  /** Limit to a single product id. */
  productId?: string;
  /** Restrict to a traffic source ('ad' | 'organic'). Omit for all sources. */
  source?: TrafficSource;
}

function scopedCount(scope: StatsScope) {
  let q = supabase.from('product_views').select('*', { count: 'exact', head: true });
  if (scope.since) q = q.gte('first_seen', scope.since.toISOString());
  if (scope.productId) q = q.eq('product_id', scope.productId);
  if (scope.source) q = q.eq('source', scope.source);
  return q;
}

/**
 * Conversion stats, optionally scoped to a period and/or a single product.
 *
 * Prefers AD-attributed traffic: when the `source` column exists (migration
 * 0013), only views from paid clicks (fbclid/ttclid/gclid/utm) count toward the
 * rate, so organic Google visitors no longer deflate the conversion %. Falls
 * back to ALL traffic when the column isn't there yet — the query simply errors
 * and we re-run unscoped, never showing a broken 0%.
 * Uses exact head counts so it stays cheap regardless of table size.
 */
export async function fetchConversionStats(scope: StatsScope = {}): Promise<ConversionStats> {
  try {
    const adScope: StatsScope = { ...scope, source: 'ad' };
    const [adViewsRes, adConvRes] = await Promise.all([
      scopedCount(adScope),
      scopedCount(adScope).eq('converted', true),
    ]);
    if (!adViewsRes.error) {
      // `source` column present → report ad-attributed conversion (organic excluded).
      const viewers = adViewsRes.count ?? 0;
      const conversions = adConvRes.count ?? 0;
      return { viewers, conversions, rate: viewers > 0 ? (conversions / viewers) * 100 : 0 };
    }
    // Fallback: count every visit (pre-migration behaviour).
    const [viewersRes, convRes] = await Promise.all([
      scopedCount(scope),
      scopedCount(scope).eq('converted', true),
    ]);
    const viewers = viewersRes.count ?? 0;
    const conversions = convRes.count ?? 0;
    return { viewers, conversions, rate: viewers > 0 ? (conversions / viewers) * 100 : 0 };
  } catch (e) {
    console.error('[views] fetchConversionStats', e);
    return { viewers: 0, conversions: 0, rate: 0 };
  }
}

export interface DeviceBreakdown { mobile: number; desktop: number; tablet: number; total: number; }

/** Unique-visitor counts per device class, optionally scoped. */
export async function fetchDeviceBreakdown(scope: StatsScope = {}): Promise<DeviceBreakdown> {
  try {
    const [mobile, desktop, tablet] = await Promise.all([
      scopedCount(scope).eq('device', 'mobile'),
      scopedCount(scope).eq('device', 'desktop'),
      scopedCount(scope).eq('device', 'tablet'),
    ]);
    const m = mobile.count ?? 0, d = desktop.count ?? 0, ta = tablet.count ?? 0;
    return { mobile: m, desktop: d, tablet: ta, total: m + d + ta };
  } catch (e) {
    console.error('[views] fetchDeviceBreakdown', e);
    return { mobile: 0, desktop: 0, tablet: 0, total: 0 };
  }
}
