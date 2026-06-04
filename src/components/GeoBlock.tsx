import { ReactNode, useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { getVisitorGeo } from '../lib/tracking';
import { fetchEnabledMarkets, isWorldwideEnabled } from '../admin/data/markets';

type State = 'checking' | 'allowed' | 'blocked';

const CACHE_KEY = 'cauri_geo_allowed';
const GEO_TIMEOUT_MS = 2500;

/**
 * Wraps the storefront and enforces the merchant's geo rules — but is built to
 * be FAST and fail-open so a slow/blocked IP lookup never stalls the store.
 *
 * Speed strategy (in order):
 *  1. If a previous "allowed" decision is cached for this session → render
 *     instantly, no network at all.
 *  2. Fetch the (fast) Supabase markets list FIRST. If the store is open to
 *     everyone (no markets) or Worldwide mode is ON, allow immediately and
 *     NEVER call the slow external IP-geolocation API.
 *  3. Only when specific countries are restricted do we look up the visitor's
 *     country — and even then we race it against a short timeout and fail-open.
 *
 * The Vercel edge middleware is the real, zero-latency enforcement layer; this
 * client check is a secondary safety net, so failing open here is correct.
 */
export function GeoBlock({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => {
    try {
      return sessionStorage.getItem(CACHE_KEY) === '1' ? 'allowed' : 'checking';
    } catch {
      return 'checking';
    }
  });
  const [country, setCountry] = useState<string>('');

  useEffect(() => {
    // Decide exactly once on mount. If a prior "allowed" decision is cached,
    // we're already showing the store — nothing to do.
    try {
      if (sessionStorage.getItem(CACHE_KEY) === '1') return;
    } catch { /* ignore */ }
    let cancelled = false;

    const allow = () => {
      if (cancelled) return;
      try { sessionStorage.setItem(CACHE_KEY, '1'); } catch { /* ignore */ }
      setState('allowed');
    };

    (async () => {
      try {
        const markets = await fetchEnabledMarkets();
        if (cancelled) return;

        // Open store (no markets) OR Worldwide mode → allow everyone instantly.
        if (!markets || markets.length === 0 || isWorldwideEnabled(markets)) {
          allow();
          return;
        }

        // Restricted: we now need the visitor's country. Race the lookup against
        // a short timeout so a slow IP API can't freeze the store — fail open.
        const geo = await Promise.race([
          getVisitorGeo(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), GEO_TIMEOUT_MS)),
        ]);
        if (cancelled) return;

        const cc = (geo?.country_code ?? '').toUpperCase();
        if (!cc) { allow(); return; } // unknown country → fail open

        setCountry(cc);
        const ok = markets.some((m) => m.country_code.toUpperCase() === cc);
        if (ok) { allow(); return; }
        setState('blocked');
      } catch {
        allow();
      }
    })();

    return () => { cancelled = true; };
    // Runs once on mount; the cache check above handles the already-allowed case.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Optimistic + fast: render the store immediately and only swap to the block
  // screen if the visitor is *confirmed* outside the allowed markets. The Vercel
  // edge middleware already blocks restricted visitors before any HTML loads, so
  // this client check is a safety net — never a reason to delay first paint.
  if (state === 'blocked') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="max-w-md text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FF9800]/15 flex items-center justify-center mb-5">
            <Globe className="w-8 h-8 text-[#FF9800]" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground mb-2">Boutique non disponible dans votre région</h1>
          <p className="text-sm text-muted leading-relaxed">
            Cauri Shop n'est pas encore disponible dans votre pays{country ? ` (${country})` : ''}.
            Suivez-nous pour être notifié dès l'ouverture.
          </p>
          <p className="text-xs text-muted mt-4 font-medium">
            Store not available in your region.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
