/**
 * Tracks which products currently have an active (launched) ad campaign so the
 * Products list can show a persistent green "Push" badge.
 *
 * Stored in localStorage (per browser) for now — survives reloads. A
 * DB-backed `product_campaigns` table is the future upgrade for cross-device
 * truth and real on/off reconciliation from Meta.
 */
const KEY = 'cauri_active_campaigns_v1';

function read(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function write(set: Set<string>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...set].slice(-2000)));
  } catch {
    /* localStorage unavailable — badge just won't persist */
  }
}

export function isCampaignActive(productId: string): boolean {
  return read().has(productId);
}

export function activeCampaignIds(): Set<string> {
  return read();
}

export function markCampaignActive(productId: string): void {
  const set = read();
  set.add(productId);
  write(set);
  notify();
}

export function clearCampaign(productId: string): void {
  const set = read();
  set.delete(productId);
  write(set);
  notify();
}

// Let the Products list refresh its badges immediately after a launch in the
// same tab (storage events only fire across tabs).
const EVENT = 'cauri:campaign-status-changed';
function notify(): void {
  try { window.dispatchEvent(new CustomEvent(EVENT)); } catch { /* SSR */ }
}
export function onCampaignStatusChange(cb: () => void): () => void {
  const handler = () => cb();
  window.addEventListener(EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
