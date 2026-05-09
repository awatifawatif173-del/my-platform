/**
 * Storefront pixel firing.
 * Reads `integrations` rows from Supabase, injects Meta + TikTok pixels
 * client-side, exposes `fireEvent()` to trigger Lead/Purchase/etc.
 */
import { fetchEnabledIntegrations, type Integration } from '../admin/data/integrations';

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    ttq?: { track: (event: string, data?: Record<string, unknown>) => void; load: (id: string) => void; page: () => void };
  }
}

let activeIntegrations: Integration[] = [];

function injectMetaPixel(pixelId: string) {
  if (window.fbq) return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (function (f: any, b: any, e: any, v: any) {
    if (f.fbq) return;
    const n: any = f.fbq = function () { (n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    const t = b.createElement(e); t.async = true; t.src = v;
    const s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq?.('init', pixelId);
  window.fbq?.('track', 'PageView');
}

function injectTikTokPixel(pixelId: string) {
  if (window.ttq) return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (function (w: any, d: any, t: any) {
    w.TiktokAnalyticsObject = t;
    const ttq: any = w[t] = w[t] || [];
    ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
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
  window.ttq?.load(pixelId);
  window.ttq?.page();
}

/** Init all enabled pixels on storefront mount. */
export async function initStorefrontPixels(): Promise<void> {
  try {
    activeIntegrations = await fetchEnabledIntegrations();
    for (const integ of activeIntegrations) {
      const pid = integ.config?.pixel_id;
      if (!pid) continue;
      if (integ.provider === 'meta_pixel') injectMetaPixel(pid);
      if (integ.provider === 'tiktok_pixel') injectTikTokPixel(pid);
    }
  } catch (e) {
    console.warn('[pixels] init failed', e);
  }
}

/** Fire a tracking event across all configured pixels. */
export function fireEvent(eventType: 'Lead' | 'Purchase' | 'AddToCart' | 'ViewContent', data?: Record<string, unknown>): void {
  try {
    if (window.fbq) window.fbq('track', eventType, data);
    if (window.ttq) {
      // TikTok event names mapping
      const tk = eventType === 'Purchase' ? 'CompletePayment' : eventType === 'Lead' ? 'SubmitForm' : eventType;
      window.ttq.track(tk, data);
    }
  } catch (e) {
    console.warn('[pixels] fireEvent failed', e);
  }
}
