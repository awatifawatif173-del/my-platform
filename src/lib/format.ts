import { formatPrice } from './currency';

/**
 * Legacy formatter — still callable as `formatFcfa(amount)` to keep the older
 * call sites working, now currency-aware via an optional country/currency code.
 * Prefer `formatPrice(amount, code)` directly in new code.
 */
export function formatFcfa(amount: number, hint?: string): string {
  if (!hint) return amount.toLocaleString('fr-FR');
  return formatPrice(amount, hint);
}

/**
 * Premium fallback Unsplash image picker for missing product images.
 * Cycles through a curated set of warm, brand-aligned shots.
 */
const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1608222351212-18fe0ec7b13b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1615397323753-48970e70b3b4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1200&q=80',
];

export function fallbackImage(seed: string | number, index = 0): string {
  const s = String(seed);
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0;
  const idx = Math.abs(hash + index) % FALLBACK_IMAGES.length;
  return FALLBACK_IMAGES[idx];
}
