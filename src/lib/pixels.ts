/**
 * Storefront pixel firing.
 * Reads `integrations` rows from Supabase and injects EVERY configured pixel
 * (one per ad account) client-side, then exposes `fireEvent()` to fan a single
 * Lead/Purchase/etc. out to all of them.
 */
import { fetchEnabledIntegrations, activePixelIds, pixelEntries, type Integration, type PixelEntry } from '../admin/data/integrations';

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    ttq?: {
      track: (event: string, data?: Record<string, unknown>) => void;
      load: (id: string) => void;
      page: () => void;
      instance?: (id: string) => { track: (event: string, data?: Record<string, unknown>) => void };
    };
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

let activeIntegrations: Integration[] = [];

// Pixels we have actually injected — used so `fireEvent` fans out to all of them
// and so re-initialising never double-injects the same pixel.
let metaBaseLoaded = false;
let gtagBaseLoaded = false;
const initedMetaPixels = new Set<string>();
const loadedTikTokPixels = new Set<string>();
const initedGooglePixels = new Set<string>();
/** Google Ads conversion labels per AW- id, captured at init so `fireEvent`
 *  can build the `send_to` (`AW-123/<label>`) for each configured account. */
const googleConversions = new Map<string, { purchaseLabel?: string; leadLabel?: string }>();

// Pixel init reads integrations from Supabase (async). On a fresh ad landing the
// product page can fire ViewContent BEFORE init finishes — without buffering,
// that high-value event would be dropped. We queue any event fired pre-init and
// flush it the moment the pixels are ready, so no ad-attributed signal is lost.
let pixelsReady = false;
type PixelEventName = 'Lead' | 'Purchase' | 'AddToCart' | 'ViewContent' | 'InitiateCheckout';
interface PixelEventOpts { eventId?: string }
const pendingEvents: Array<{ type: PixelEventName; data?: Record<string, unknown>; opts?: PixelEventOpts }> = [];

// Events already sent this page-load, keyed by `${type}:${eventId}`. A Purchase
// can be triggered more than once (double-tap confirm, a re-render, a retry) —
// firing the SAME event id twice would inflate the pixel count above the real
// number of orders. We drop the duplicate locally AND pass the id to Meta/TikTok
// so their server-side dedup catches anything that slips through.
const firedEventKeys = new Set<string>();

/** Load the Meta base library once (idempotent). */
function loadMetaBase(): void {
  if (metaBaseLoaded || window.fbq) { metaBaseLoaded = true; return; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (function (f: any, b: any, e: any, v: any) {
    if (f.fbq) return;
    const n: any = f.fbq = function () { (n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    const t = b.createElement(e); t.async = true; t.src = v;
    const s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  metaBaseLoaded = true;
}

/**
 * Initialise one or more Meta pixels. Meta fans a plain `fbq('track', …)` out
 * to EVERY initialised pixel, so multiple ad accounts each receive the event.
 */
function initMetaPixels(ids: string[]): void {
  loadMetaBase();
  let added = false;
  for (const id of ids) {
    if (initedMetaPixels.has(id)) continue;
    window.fbq?.('init', id);
    initedMetaPixels.add(id);
    added = true;
  }
  if (added) window.fbq?.('track', 'PageView');
}

/** Load the TikTok base library once (idempotent). */
function loadTikTokBase(): void {
  if (window.ttq) return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (function (w: any, d: any, t: any) {
    w.TiktokAnalyticsObject = t;
    const ttq: any = w[t] = w[t] || [];
    ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'instance'];
    ttq.setAndDefer = function (t: any, e: any) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
    for (let i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
    ttq.instance = function (t: any) { const e = ttq._i[t] || []; for (let n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; };
    ttq.load = function (e: any, n: any) {
      const i = 'https://analytics.tiktok.com/i18n/pixel/events.js';
      ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = i; ttq._t = ttq._t || {}; ttq._t[e] = +new Date(); ttq._o = ttq._o || {}; ttq._o[e] = n || {};
      const o = document.createElement('script'); o.type = 'text/javascript'; o.async = !0; o.src = i + '?sdkid=' + e + '&lib=' + t;
      const a = document.getElementsByTagName('script')[0]; a.parentNode!.insertBefore(o, a);
    };
  })(window, document, 'ttq');
}

/** Initialise one or more TikTok pixels (each is its own instance). */
function initTikTokPixels(ids: string[]): void {
  loadTikTokBase();
  let added = false;
  for (const id of ids) {
    if (loadedTikTokPixels.has(id)) continue;
    window.ttq?.load(id);
    loadedTikTokPixels.add(id);
    added = true;
  }
  if (added) window.ttq?.page();
}

/** Load the Google tag (gtag.js) base once (idempotent). */
function loadGtagBase(firstId: string): void {
  if (gtagBaseLoaded || window.gtag) { gtagBaseLoaded = true; return; }
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(firstId)}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  // gtag must forward its raw `arguments` to the dataLayer — keep this exact
  // (non-arrow) shape Google expects; an arrow fn has no `arguments`.
  window.gtag = function gtag() { window.dataLayer!.push(arguments); };
  window.gtag('js', new Date());
  gtagBaseLoaded = true;
}

/**
 * Initialise one or more Google Ads tags. `gtag('config', AW-id)` enables
 * remarketing + page-view tracking for each account; the per-account
 * conversion labels are stored so `fireEvent` can report Lead/Purchase.
 */
function initGooglePixels(entries: PixelEntry[]): void {
  const ids = entries.map((e) => e.id.trim()).filter(Boolean);
  if (ids.length === 0) return;
  loadGtagBase(ids[0]);
  for (const e of entries) {
    const id = e.id.trim();
    if (!id) continue;
    googleConversions.set(id, {
      purchaseLabel: e.purchaseLabel?.trim() || undefined,
      leadLabel: e.leadLabel?.trim() || undefined,
    });
    if (initedGooglePixels.has(id)) continue;
    window.gtag?.('config', id); // sends the first page_view automatically
    initedGooglePixels.add(id);
  }
}

/** Fire a Google Ads conversion for one account, when a label is configured. */
function fireGoogleConversion(id: string, label: string | undefined, data?: Record<string, unknown>): void {
  if (!label) return; // no label → only remarketing, never a phantom conversion
  const params: Record<string, unknown> = { send_to: `${id}/${label}` };
  if (typeof data?.value === 'number') params.value = data.value;
  if (typeof data?.currency === 'string') params.currency = data.currency;
  window.gtag?.('event', 'conversion', params);
}

/** Init all enabled pixels on storefront mount. */
export async function initStorefrontPixels(): Promise<void> {
  try {
    activeIntegrations = await fetchEnabledIntegrations();
    const metaIds = new Set<string>();
    const tiktokIds = new Set<string>();
    const googleEntries: PixelEntry[] = [];
    for (const integ of activeIntegrations) {
      const ids = activePixelIds(integ.config);
      if (integ.provider === 'meta_pixel') ids.forEach((id) => metaIds.add(id));
      else if (integ.provider === 'tiktok_pixel') ids.forEach((id) => tiktokIds.add(id));
      else if (integ.provider === 'google_ads') {
        for (const e of pixelEntries(integ.config)) {
          if (e.enabled !== false && e.id && e.id.trim()) googleEntries.push(e);
        }
      }
    }
    if (metaIds.size > 0) initMetaPixels([...metaIds]);
    if (tiktokIds.size > 0) initTikTokPixels([...tiktokIds]);
    if (googleEntries.length > 0) initGooglePixels(googleEntries);
  } catch (e) {
    console.warn('[pixels] init failed', e);
  } finally {
    // Ready (even with zero pixels) — flush anything fired during init so the
    // first ViewContent/AddToCart from an ad landing isn't lost.
    pixelsReady = true;
    const queued = pendingEvents.splice(0, pendingEvents.length);
    for (const ev of queued) fireEvent(ev.type, ev.data, ev.opts);
  }
}

/** Re-fire a PageView on SPA route changes so the pixels register every page,
 *  not just the first load (key for accurate reach + retargeting audiences). */
export function trackPageView(): void {
  try {
    if (window.fbq && initedMetaPixels.size > 0) window.fbq('track', 'PageView');
    if (window.ttq && loadedTikTokPixels.size > 0) window.ttq.page();
    if (window.gtag && initedGooglePixels.size > 0) {
      for (const id of initedGooglePixels) window.gtag('event', 'page_view', { send_to: id });
    }
  } catch { /* never break navigation */ }
}

/**
 * Fire a tracking event across EVERY configured pixel (all ad accounts).
 *
 * Pass `opts.eventId` for conversion events (Purchase/Lead) tied to a real
 * order: it deduplicates the event so the pixel count matches the number of
 * actual orders, even if the event is dispatched more than once.
 */
export function fireEvent(
  eventType: PixelEventName,
  data?: Record<string, unknown>,
  opts?: PixelEventOpts,
): void {
  // Buffer until the pixels finish initialising (see pendingEvents above).
  if (!pixelsReady) { pendingEvents.push({ type: eventType, data, opts }); return; }
  // Local dedup: never send the same (event, id) twice from this page-load.
  const eventId = opts?.eventId;
  if (eventId) {
    const key = `${eventType}:${eventId}`;
    if (firedEventKeys.has(key)) return;
    firedEventKeys.add(key);
  }
  try {
    // Meta: one track() call fans out to every initialised pixel. The 4th arg
    // carries the eventID Meta uses to dedup browser + server (CAPI) events.
    const fbq = window.fbq;
    if (fbq && initedMetaPixels.size > 0) {
      if (eventId) fbq('track', eventType, data, { eventID: eventId });
      else fbq('track', eventType, data);
    }
    // TikTok: fire per-instance so each loaded pixel receives the event.
    const ttq = window.ttq;
    if (ttq && loadedTikTokPixels.size > 0) {
      const tk = eventType === 'Purchase' ? 'CompletePayment'
        : eventType === 'Lead' ? 'SubmitForm'
        : eventType; // ViewContent / AddToCart / InitiateCheckout map 1:1 on TikTok
      // TikTok dedups on a top-level `event_id` passed in the properties.
      const payload = eventId ? { ...(data ?? {}), event_id: eventId } : data;
      for (const id of loadedTikTokPixels) {
        const inst = ttq.instance ? ttq.instance(id) : ttq;
        inst.track(tk, payload);
      }
    }
    // Google Ads: only Lead/Purchase count as conversions (each needs its own
    // label); page-views/remarketing are already handled by gtag('config').
    if (window.gtag && initedGooglePixels.size > 0 && (eventType === 'Purchase' || eventType === 'Lead')) {
      for (const id of initedGooglePixels) {
        const conv = googleConversions.get(id);
        fireGoogleConversion(id, eventType === 'Purchase' ? conv?.purchaseLabel : conv?.leadLabel, data);
      }
    }
  } catch (e) {
    console.warn('[pixels] fireEvent failed', e);
  }
}
