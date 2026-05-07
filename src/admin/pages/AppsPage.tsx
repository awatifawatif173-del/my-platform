import { useState } from 'react';
import { motion } from 'motion/react';
import { Boxes, Check, Plus, Search } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { MOCK_APPS, AdminApp } from '../data/mock';
import { useLocale } from '../contexts/LocaleContext';

const CATEGORIES: { code: AdminApp['category'] | 'all'; label: string }[] = [
  { code: 'all', label: 'Tout' },
  { code: 'pixels', label: 'Pixels & Tracking' },
  { code: 'analytics', label: 'Analytics' },
  { code: 'shipping', label: 'Livraison' },
  { code: 'messaging', label: 'Messagerie' },
  { code: 'productivity', label: 'Productivité' },
  { code: 'tools', label: 'Outils' },
];

export function AppsPage() {
  const { t } = useLocale();
  const [apps, setApps] = useState<AdminApp[]>(MOCK_APPS);
  const [category, setCategory] = useState<AdminApp['category'] | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = apps.filter((a) => {
    if (category !== 'all' && a.category !== category) return false;
    if (query && !a.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  function toggleConnect(id: string) {
    setApps((arr) => arr.map((a) => (a.id === id ? { ...a, connected: !a.connected } : a)));
  }

  const connectedCount = apps.filter((a) => a.connected).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/15 flex items-center justify-center">
            <Boxes className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{t('apps.title')}</h2>
            <p className="text-xs text-[var(--admin-muted)] font-medium">{connectedCount} sur {apps.length} applications connectées.</p>
          </div>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('apps.search')}
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/15 transition"
          />
        </div>
      </div>

      {/* Category pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CATEGORIES.map((c) => (
          <button
            key={c.code}
            onClick={() => setCategory(c.code)}
            className={[
              'px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border',
              category === c.code
                ? 'bg-[#FF9800] text-white border-transparent shadow-sm shadow-[#FF9800]/30'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-soft)] border-[var(--admin-border)] hover:bg-[var(--admin-hover)]',
            ].join(' ')}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((app, i) => (
          <motion.div
            key={app.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.3 }}
          >
            <Card className="group hover:shadow-[0_4px_8px_rgba(0,0,0,0.06),0_24px_48px_-16px_rgba(0,0,0,0.12)] transition-shadow h-full flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 shadow-sm"
                    style={{ backgroundColor: app.color + '20', color: app.color }}
                  >
                    {app.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-[var(--admin-text)] text-sm leading-tight truncate">{app.name}</h3>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-[var(--admin-muted)] mt-0.5 capitalize">{app.category}</p>
                  </div>
                </div>
                {app.connected && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full whitespace-nowrap">
                    <Check className="w-3 h-3" /> Connectée
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--admin-muted)] font-medium leading-relaxed flex-1">{app.description}</p>
              <button
                onClick={() => toggleConnect(app.id)}
                className={[
                  'mt-4 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-extrabold transition-all',
                  app.connected
                    ? 'bg-[var(--admin-hover)] text-[var(--admin-text)] hover:bg-red-500/10 hover:text-red-600'
                    : 'bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-sm shadow-[#FF9800]/30 hover:from-[#E68A00]',
                ].join(' ')}
              >
                {app.connected ? t('apps.disconnect') : (<><Plus className="w-3.5 h-3.5" /> {t('apps.connect')}</>)}
              </button>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
