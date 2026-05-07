import { ReactNode, useEffect, useState } from 'react';
import { Globe, Loader2 } from 'lucide-react';
import { getVisitorGeo } from '../lib/tracking';
import { fetchEnabledMarkets } from '../admin/data/markets';

type State = 'checking' | 'allowed' | 'blocked';

/**
 * Wraps the storefront. Fetches visitor IP country and the enabled markets,
 * blocks if visitor is outside activated markets.
 *
 * Defaults to ALLOWED if either lookup fails (no false negatives at launch).
 */
export function GeoBlock({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>('checking');
  const [country, setCountry] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [geo, markets] = await Promise.all([getVisitorGeo(), fetchEnabledMarkets()]);
        if (cancelled) return;

        // Empty markets list = no restriction (open store)
        if (!markets || markets.length === 0) { setState('allowed'); return; }

        const cc = (geo?.country_code ?? '').toUpperCase();
        setCountry(cc);
        if (!cc) { setState('allowed'); return; }

        const allowed = markets.some((m) => m.country_code.toUpperCase() === cc);
        setState(allowed ? 'allowed' : 'blocked');
      } catch {
        if (!cancelled) setState('allowed');
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (state === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-[#FF9800]" />
      </div>
    );
  }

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
