import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Check, Globe, Loader2, Save, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { fetchMarkets, setMarketEnabled, setWorldwide, isWorldwideCode } from '../data/markets';
import { useLocale } from '../contexts/LocaleContext';
import { allCountries } from '../../lib/countries';

const ALL_COUNTRIES = allCountries();

export function MarketsPage() {
  const { t } = useLocale();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [query, setQuery] = useState('');
  const [enabled, setEnabled] = useState<Set<string>>(new Set());
  const [initialEnabled, setInitialEnabled] = useState<Set<string>>(new Set());
  const [worldwide, setWorldwideState] = useState(false);
  const [initialWorldwide, setInitialWorldwide] = useState(false);

  useEffect(() => {
    fetchMarkets()
      .then((mkts) => {
        const ww = mkts.some((m) => m.enabled && isWorldwideCode(m.country_code));
        // Real country codes only — never surface the worldwide sentinel as a country.
        const codes = new Set(
          mkts
            .filter((m) => m.enabled && !isWorldwideCode(m.country_code))
            .map((m) => m.country_code.toUpperCase()),
        );
        setEnabled(codes);
        setInitialEnabled(new Set(codes));
        setWorldwideState(ww);
        setInitialWorldwide(ww);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => ALL_COUNTRIES.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.code.toLowerCase().includes(query.toLowerCase())),
    [query],
  );

  const enabledList = useMemo(() => ALL_COUNTRIES.filter((c) => enabled.has(c.code)), [enabled]);

  function toggle(code: string) {
    setEnabled((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code); else next.add(code);
      return next;
    });
    setSaved(false);
  }

  function toggleWorldwide() {
    setWorldwideState((w) => !w);
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    const ops: Promise<void>[] = [];

    if (worldwide !== initialWorldwide) {
      ops.push(setWorldwide(worldwide));
    }

    const allCodes = new Set([...enabled, ...initialEnabled]);
    for (const code of allCodes) {
      const wasEnabled = initialEnabled.has(code);
      const isEnabled = enabled.has(code);
      if (wasEnabled !== isEnabled) {
        const c = ALL_COUNTRIES.find((country) => country.code === code);
        ops.push(
          setMarketEnabled(code, isEnabled, c ? { country_name: c.name, flag_emoji: c.flag } : undefined),
        );
      }
    }
    await Promise.all(ops);
    setInitialEnabled(new Set(enabled));
    setInitialWorldwide(worldwide);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  const hasChanges =
    worldwide !== initialWorldwide ||
    [...enabled].some((c) => !initialEnabled.has(c)) ||
    [...initialEnabled].some((c) => !enabled.has(c));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-[var(--admin-muted)]">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-sm font-medium">{t('common.loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link to="/admin/apps" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF9800] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> {t('markets.back')}
      </Link>

      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-[#FF9800]/15 flex items-center justify-center">
          <Globe className="w-5 h-5 text-[#FF9800]" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{t('markets.title')}</h2>
          <p className="text-xs text-[var(--admin-muted)] font-medium">{t('markets.subtitle')}</p>
        </div>
      </div>

      {/* ── Worldwide master switch ── */}
      <Card padded={false}>
        <button
          type="button"
          onClick={toggleWorldwide}
          className={[
            'w-full flex items-center gap-4 p-4 sm:p-5 text-left transition-colors rounded-[inherit]',
            worldwide ? 'bg-[#FF9800]/8' : 'hover:bg-[var(--admin-hover)]',
          ].join(' ')}
          aria-pressed={worldwide}
        >
          <div
            className={[
              'w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 transition-all',
              worldwide ? 'bg-gradient-to-br from-[#FF9800] to-[#E07B25] shadow-md shadow-[#FF9800]/30 scale-105' : 'bg-[var(--admin-hover)]',
            ].join(' ')}
          >
            🌍
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm sm:text-base font-extrabold text-[var(--admin-text)]">{t('markets.worldwideTitle')}</p>
            <p className="text-[11px] sm:text-xs text-[var(--admin-muted)] font-medium leading-relaxed mt-0.5">{t('markets.worldwideDesc')}</p>
          </div>
          {/* iOS-style switch */}
          <span
            className={[
              'relative w-12 h-7 rounded-full shrink-0 transition-colors duration-300',
              worldwide ? 'bg-[#FF9800]' : 'bg-[var(--admin-border)]',
            ].join(' ')}
          >
            <span
              className={[
                'absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-300',
                worldwide ? 'translate-x-5' : 'translate-x-0',
              ].join(' ')}
            />
          </span>
        </button>
        {worldwide && (
          <div className="px-4 sm:px-5 pb-4 -mt-1">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
              <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={3} />
              <span>{t('markets.worldwideActive')}</span>
            </div>
          </div>
        )}
      </Card>

      <div className={[
        'grid grid-cols-1 lg:grid-cols-5 gap-4 items-start transition-opacity duration-300',
        worldwide ? 'opacity-50' : 'opacity-100',
      ].join(' ')}>
        {/* Left: all countries */}
        <div className="lg:col-span-3">
          <Card padded={false}>
            <div className="p-4 border-b border-[var(--admin-border)]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)] mb-2">{t('markets.allCountries')}</p>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('markets.search')}
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-muted)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/10 transition"
                />
              </div>
            </div>
            <div className="overflow-y-auto max-h-[480px] divide-y divide-[var(--admin-border)]">
              {filtered.map((c) => {
                const isOn = enabled.has(c.code);
                return (
                  <motion.button
                    key={c.code}
                    onClick={() => toggle(c.code)}
                    whileTap={{ scale: 0.98 }}
                    className={[
                      'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors',
                      isOn ? 'bg-[#FF9800]/6' : 'hover:bg-[var(--admin-hover)]',
                    ].join(' ')}
                  >
                    <span className="text-2xl leading-none w-8 text-center">{c.flag}</span>
                    <span className="flex-1 text-sm font-semibold text-[var(--admin-text)]">{c.name}</span>
                    <span className="text-[10px] font-bold text-[var(--admin-muted)] w-7">{c.code}</span>
                    <span className={[
                      'w-5 h-5 rounded-md flex items-center justify-center border-2 transition-all',
                      isOn ? 'bg-[#FF9800] border-[#FF9800]' : 'border-[var(--admin-border)] bg-transparent',
                    ].join(' ')}>
                      {isOn && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                    </span>
                  </motion.button>
                );
              })}
              {filtered.length === 0 && (
                <div className="py-12 text-center text-sm text-[var(--admin-muted)]">{t('common.noData')}</div>
              )}
            </div>
          </Card>
        </div>

        {/* Right: selected + save */}
        <div className="lg:col-span-2 lg:sticky lg:top-20 space-y-4">
          <Card padded={false}>
            <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('markets.enabledPanel')}</p>
              <span className="text-xs font-extrabold text-[#FF9800] bg-[#FF9800]/10 px-2 py-0.5 rounded-full">{enabledList.length}</span>
            </div>
            <div className="p-4 min-h-[160px]">
              {enabledList.length === 0 ? (
                <p className="text-xs text-[var(--admin-muted)] text-center py-8">{t('markets.noneSelected')}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence>
                    {enabledList.map((c) => (
                      <motion.span
                        key={c.code}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="inline-flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-xl bg-[#FF9800]/10 border border-[#FF9800]/30 text-xs font-bold text-[#FF9800]"
                      >
                        <span className="text-base leading-none">{c.flag}</span>
                        <span>{c.name}</span>
                        <button
                          onClick={() => toggle(c.code)}
                          className="w-4 h-4 rounded-md hover:bg-[#FF9800]/20 flex items-center justify-center transition"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-[var(--admin-border)]">
              <motion.button
                onClick={handleSave}
                disabled={saving || !hasChanges}
                whileTap={{ scale: 0.97 }}
                className={[
                  'w-full py-2.5 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all',
                  saved
                    ? 'bg-emerald-500 text-white'
                    : hasChanges
                    ? 'bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00]'
                    : 'bg-[var(--admin-hover)] text-[var(--admin-muted)] cursor-not-allowed',
                ].join(' ')}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {saving ? t('common.loading') : saved ? t('store.saved') : t('markets.save')}
              </motion.button>
            </div>
          </Card>

          <Card>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4 text-blue-500" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[var(--admin-text)] mb-1">{t('markets.howItWorks')}</p>
                <p className="text-[11px] text-[var(--admin-muted)] leading-relaxed">{t('markets.howItWorksDesc')}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
