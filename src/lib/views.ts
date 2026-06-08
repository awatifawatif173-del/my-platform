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

// Dedupe within a single page lifecycle so re-renders don't spam the DB
// (the (product_id, visitor_id) PK already dedupes across sessions).
const recordedViews = new Set<string>();

/** Record a unique product-page view (deduped per browser). Fire-and-forget. */
export function recordProductView(productId: string | undefined | null): void {
  if (!productId || recordedViews.has(productId)) return;
  recordedViews.add(productId);
  try {
    void supabase
      .from('product_views')
      .upsert(
        { product_id: productId, visitor_id: getVisitorId(), device: detectDevice() },
        { onConflict: 'product_id,visitor_id', ignoreDuplicates: true },
      )
      .then(undefined, () => {});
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
}

function scopedCount(scope: StatsScope) {
  let q = supabase.from('product_views').select('*', { count: 'exact', head: true });
  if (scope.since) q = q.gte('first_seen', scope.since.toISOString());
  if (scope.productId) q = q.eq('product_id', scope.productId);
  return q;
}

/**
 * Conversion stats, optionally scoped to a period and/or a single product.
 * Uses exact head counts so it stays cheap regardless of table size.
 */
export async function fetchConversionStats(scope: StatsScope = {}): Promise<ConversionStats> {
  try {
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
