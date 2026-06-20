/**
 * Searchable country picker (typeahead combobox).
 *
 * Click → a search box opens with the full, worldwide country list; type the
 * first letters of a country and the list narrows instantly (accent- and
 * case-insensitive, matches the name or the ISO code). Used by the product
 * "Market" field so any country in Africa or the world can be picked fast.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Search } from 'lucide-react';
import { allCountries } from '../../lib/countries';

/** Strip accents + lowercase so "senegal" matches "Sénégal", "cote" → "Côte". */
function norm(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export function CountrySelect({
  value,
  onChange,
  placeholder = 'Choisir un pays…',
  searchPlaceholder = 'Rechercher un pays…',
  id,
}: {
  value: string;
  onChange: (code: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const countries = allCountries();
  const selected = useMemo(
    () => (value ? countries.find((c) => c.code === value.toUpperCase()) : undefined),
    [countries, value],
  );

  const list = useMemo(() => {
    const nq = norm(q);
    if (!nq) return countries;
    return countries.filter((c) => norm(c.name).includes(nq) || c.code.toLowerCase().includes(nq));
  }, [countries, q]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  // Reset the search + highlight whenever the menu opens, and focus the box.
  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Keep the highlighted row in range as the filtered list shrinks/grows.
  useEffect(() => { setActive(0); }, [q]);

  function pick(code: string) {
    onChange(code);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, list.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const c = list[active];
      if (c) pick(c.code);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        id={id}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 focus:ring-[3px] focus:ring-[#FF9800]/12 hover:border-[#FF9800]/40 transition"
      >
        {selected ? (
          <>
            <span className="text-base leading-none">{selected.flag}</span>
            <span className="flex-1 text-left truncate">{selected.name}</span>
            <span className="text-[10px] font-bold text-[var(--admin-muted)]">{selected.code}</span>
          </>
        ) : (
          <span className="flex-1 text-left truncate text-[var(--admin-muted)]">{placeholder}</span>
        )}
        <ChevronDown className={['w-4 h-4 text-[var(--admin-muted)] transition-transform shrink-0', open ? 'rotate-180' : ''].join(' ')} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute top-full mt-1 left-0 right-0 z-50 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden"
          >
            <div className="p-2 border-b border-[var(--admin-border)]">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder={searchPlaceholder}
                  className="w-full h-8 pl-8 pr-3 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50"
                />
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto py-1.5">
              {list.map((c, i) => (
                <button
                  key={c.code}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(c.code)}
                  className={[
                    'w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold transition-colors text-left',
                    value && value.toUpperCase() === c.code
                      ? 'bg-[#FF9800]/10 text-[#FF9800]'
                      : i === active
                      ? 'bg-[var(--admin-hover)] text-[var(--admin-text)]'
                      : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]',
                  ].join(' ')}
                >
                  <span className="text-base leading-none w-6 text-center">{c.flag}</span>
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-[10px] font-bold text-[var(--admin-muted)]">{c.code}</span>
                  {value && value.toUpperCase() === c.code && <span className="text-[10px]">✓</span>}
                </button>
              ))}
              {list.length === 0 && (
                <p className="text-xs text-center py-4 text-[var(--admin-muted)]">Aucun résultat</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
