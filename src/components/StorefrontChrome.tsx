/**
 * Storefront "chrome" coordination: lets a product page tell the global Header
 * to hide its nav links and show rotating branded phrases instead (an ad-style
 * focused landing). The Header and the page are siblings under the public
 * layout, so they communicate through this small context.
 */
import { createContext, useContext, useState, useMemo, useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface ChromeState {
  hideNav: boolean;
  setHideNav: (v: boolean) => void;
}

const StorefrontChromeContext = createContext<ChromeState | null>(null);

export function StorefrontChromeProvider({ children }: { children: ReactNode }) {
  const [hideNav, setHideNav] = useState(false);
  const value = useMemo(() => ({ hideNav, setHideNav }), [hideNav]);
  return <StorefrontChromeContext.Provider value={value}>{children}</StorefrontChromeContext.Provider>;
}

export function useStorefrontChrome(): ChromeState {
  return useContext(StorefrontChromeContext) ?? { hideNav: false, setHideNav: () => {} };
}

// ── Branded marketing phrases shown in place of the nav ──────────────────────
const PHRASES = [
  '🔥 Offre limitée — aujourd’hui seulement',
  '🚚 Livraison à votre porte en 24h',
  '💳 Paiement à la livraison',
  '✅ Qualité premium garantie',
  '⭐ +10 000 clients satisfaits',
];

/** Rotating branded phrase with a smooth fade + an animated underline sweep. */
export function BrandedTicker() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % PHRASES.length), 3200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="flex-1 flex items-center justify-center px-1 overflow-hidden h-full" aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 7 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -7 }}
          transition={{ duration: 0.38, ease: 'easeOut' }}
          className="flex flex-col items-center"
        >
          <span className="text-[11px] sm:text-[13px] font-extrabold text-[#3E2723] whitespace-nowrap tracking-tight">
            {PHRASES[i]}
          </span>
          <motion.span
            initial={{ width: 0 }}
            animate={{ width: '70%' }}
            transition={{ duration: 2.8, ease: 'easeInOut' }}
            className="block h-[2px] bg-[#FF9800] rounded-full mt-0.5"
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
