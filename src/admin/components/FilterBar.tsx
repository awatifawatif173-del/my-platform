/**
 * Reusable admin filter primitives — a compact chip-style dropdown and shared
 * date-period helpers — so Orders, Products and Statistics all filter with the
 * same look and logic.
 */
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, ChevronDown, Search } from 'lucide-react';

export interface FilterOption {
  value: string;
  label: string;
  emoji?: string;
  image?: string;
  /** Small secondary line under the label (e.g. the product's market(s)). */
  sublabel?: string;
}

/** A compact chip dropdown used across the admin filter bars. */
export function FilterSelect({
  icon, value, options, onChange, allLabel = 'Tous', searchable = false, width = 'w-56',
}: {
  icon?: ReactNode;
  value: string;
  options: FilterOption[];
  onChange: (v: string) => void;
  allLabel?: string;
  searchable?: boolean;
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  const selected = options.find((o) => o.value === value);
  const list = searchable && q
    ? options.filter((o) => `${o.label} ${o.sublabel ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    : options;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:border-[#FF9800]/40 transition"
      >
        {selected?.emoji ? <span className="text-base leading-none">{selected.emoji}</span>
          : selected?.image ? <img src={selected.image} alt="" className="w-5 h-5 rounded object-cover" />
          : icon}
        <span className="max-w-[120px] truncate">{selected ? selected.label : allLabel}</span>
        <ChevronDown className={['w-3.5 h-3.5 text-[var(--admin-muted)] transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className={['absolute top-full mt-1 left-0 z-40 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden', width].join(' ')}
          >
            {searchable && (
              <div className="p-2 border-b border-[var(--admin-border)]">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
                  <input
                    autoFocus value={q} onChange={(e) => setQ(e.target.value)}
                    placeholder="Rechercher…"
                    className="w-full h-8 pl-8 pr-3 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>
            )}
            <div className="max-h-64 overflow-y-auto py-1.5">
              <OptionRow active={value === 'all'} onClick={() => { onChange('all'); setOpen(false); }} label={allLabel} />
              {list.map((o) => (
                <OptionRow
                  key={o.value}
                  active={value === o.value}
                  onClick={() => { onChange(o.value); setOpen(false); }}
                  label={o.label}
                  emoji={o.emoji}
                  image={o.image}
                  sublabel={o.sublabel}
                />
              ))}
              {list.length === 0 && <p className="text-xs text-center py-4 text-[var(--admin-muted)]">Aucun résultat</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function OptionRow({ active, onClick, label, emoji, image, sublabel }: { active: boolean; onClick: () => void; label: string; emoji?: string; image?: string; sublabel?: string }) {
  return (
    <button
      onClick={onClick}
      className={['w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold transition-colors text-left', active ? 'bg-[#FF9800]/10 text-[#FF9800]' : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]'].join(' ')}
    >
      {emoji ? <span className="text-base leading-none w-5 text-center shrink-0">{emoji}</span>
        : image ? <img src={image} alt="" className="w-6 h-6 rounded object-cover shrink-0 bg-[var(--admin-hover)]" />
        : null}
      <span className="flex-1 min-w-0">
        <span className="block truncate">{label}</span>
        {sublabel && <span className="block truncate text-[10px] font-medium text-[var(--admin-muted)] mt-0.5">{sublabel}</span>}
      </span>
      {active && <span className="ml-auto text-[10px] shrink-0">✓</span>}
    </button>
  );
}

// ──────────────────────────────────────────────────────────────
// Date period helpers (shared by Orders, Statistics, Dashboard)
// ──────────────────────────────────────────────────────────────
export type DatePreset = 'all' | 'today' | 'yesterday' | '7d' | 'month' | 'lastMonth' | 'year' | 'custom';

export const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'all', label: 'Toutes les dates' },
  { value: 'today', label: "Aujourd'hui" },
  { value: 'yesterday', label: 'Hier' },
  { value: '7d', label: '7 derniers jours' },
  { value: 'month', label: 'Ce mois' },
  { value: 'lastMonth', label: 'Le mois dernier' },
  { value: 'year', label: 'Cette année' },
  { value: 'custom', label: 'Personnalisé…' },
];

/** Inclusive [start, end) window for a preset, or null for 'all'. */
export function presetRange(preset: DatePreset): { start: Date; end: Date } | null {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const startOfDay = new Date(y, m, d);
  switch (preset) {
    case 'today': return { start: startOfDay, end: new Date(y, m, d + 1) };
    case 'yesterday': return { start: new Date(y, m, d - 1), end: startOfDay };
    case '7d': return { start: new Date(now.getTime() - 7 * 86400000), end: new Date(y, m, d + 1) };
    case 'month': return { start: new Date(y, m, 1), end: new Date(y, m + 1, 1) };
    case 'lastMonth': return { start: new Date(y, m - 1, 1), end: new Date(y, m, 1) };
    case 'year': return { start: new Date(y, 0, 1), end: new Date(y + 1, 0, 1) };
    default: return null;
  }
}

/** Does a date fall within the preset window (and optional custom from/to)? */
export function dateMatches(date: string | Date, preset: DatePreset, custom?: { from?: string; to?: string }): boolean {
  const t = new Date(date).getTime();
  if (custom?.from && t < new Date(custom.from).getTime()) return false;
  if (custom?.to && t > new Date(custom.to).getTime() + 86400000 - 1) return false;
  const r = presetRange(preset);
  if (!r) return true;
  return t >= r.start.getTime() && t < r.end.getTime();
}

export const DATE_PRESET_OPTIONS: FilterOption[] = DATE_PRESETS
  .filter((p) => p.value !== 'all')
  .map((p) => ({ value: p.value, label: p.label }));
