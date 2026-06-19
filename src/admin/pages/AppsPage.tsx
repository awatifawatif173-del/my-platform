import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Boxes, Check, Plus, Search, Settings as SettingsIcon, Globe } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useLocale } from '../contexts/LocaleContext';
import { fetchIntegrations, type IntegrationProvider } from '../data/integrations';
import { fetchActiveAppSlugs } from '../data/appsIntegrations';
import { CARRIERS } from '../../lib/carriers';

interface AppDef {
  id: string;
  provider?: IntegrationProvider;
  to?: string;
  name: string;
  category: 'pixels' | 'analytics' | 'productivity' | 'shipping' | 'messaging' | 'tools' | 'core';
  description: string;
  logoUrl?: string;
  icon?: string;
  color: string;
}

// Shipping/COD carriers are generated from the shared registry so adding one
// there automatically surfaces a card here + a config page.
const CARRIER_APPS: AppDef[] = CARRIERS.map((c) => ({
  id: c.slug,
  to: `/admin/apps/carrier/${c.slug}`,
  name: c.name,
  category: 'shipping' as const,
  description: `Synchronisation directe des commandes (sans Google Sheets). ${c.hint ?? ''}`.trim(),
  icon: c.icon,
  color: c.color,
}));

const APPS: AppDef[] = [
  { id: 'markets', to: '/admin/apps/markets', name: 'Markets & Geo-blocking', category: 'core', description: 'Activer/désactiver les pays autorisés à accéder à votre store.', icon: '🌍', color: '#FF9800' },
  ...CARRIER_APPS,
  { id: 'meta_pixel',     provider: 'meta_pixel',     name: 'Meta Pixel',         category: 'pixels',       description: 'Suivi Facebook & Instagram + Conversions API.',  logoUrl: 'https://cdn.simpleicons.org/meta/1877F2',          color: '#1877F2' },
  { id: 'tiktok_pixel',   provider: 'tiktok_pixel',   name: 'TikTok Pixel',       category: 'pixels',       description: 'Pixel TikTok Ads + Events API.',                 logoUrl: 'https://cdn.simpleicons.org/tiktok/000000',        color: '#000000' },
  { id: 'snapchat_pixel', provider: 'snapchat_pixel', name: 'Snapchat Pixel',     category: 'pixels',       description: 'Suivi Snapchat Ads.',                            logoUrl: 'https://cdn.simpleicons.org/snapchat/FFFC00',      color: '#FFFC00' },
  { id: 'google_ads',     provider: 'google_ads',     name: 'Google Ads',         category: 'pixels',       description: 'Conversions & remarketing Google.',              logoUrl: 'https://cdn.simpleicons.org/googleads/4285F4',     color: '#4285F4' },
  { id: 'whatsapp',       provider: 'whatsapp',       name: 'WhatsApp Business',  category: 'messaging',    description: 'API WhatsApp pour confirmations & notifications.', logoUrl: 'https://cdn.simpleicons.org/whatsapp/25D366',     color: '#25D366' },
  { id: 'google_sheets',  provider: 'google_sheets',  name: 'Google Sheets',      category: 'productivity', description: 'Export automatique des commandes vers Sheets.', logoUrl: 'https://cdn.simpleicons.org/googlesheets/0F9D58', color: '#0F9D58' },
];

export function AppsPage() {
  const { t } = useLocale();
  const [category, setCategory] = useState<AppDef['category'] | 'all'>('all');
  const [query, setQuery] = useState('');
  const [enabledProviders, setEnabledProviders] = useState<Set<string>>(new Set());
  const [activeCarriers, setActiveCarriers] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchIntegrations().then((list) => {
      setEnabledProviders(new Set(list.filter((i) => i.enabled).map((i) => i.provider)));
    });
    fetchActiveAppSlugs().then(setActiveCarriers);
  }, []);

  const CATEGORIES: { code: AppDef['category'] | 'all'; label: string }[] = [
    { code: 'all', label: 'Tout' },
    { code: 'core', label: 'Core' },
    { code: 'shipping', label: 'Livraison' },
    { code: 'pixels', label: 'Pixels & Tracking' },
    { code: 'messaging', label: 'Messagerie' },
    { code: 'productivity', label: 'Productivité' },
  ];

  const filtered = APPS.filter((a) => {
    if (category !== 'all' && a.category !== category) return false;
    if (query && !a.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const connectedCount = enabledProviders.size + 1 + activeCarriers.size; // +1 = Markets (always present)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/15 flex items-center justify-center">
            <Boxes className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{t('apps.title')}</h2>
            <p className="text-xs text-[var(--admin-muted)] font-medium">{connectedCount} sur {APPS.length} applications connectées.</p>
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
        {filtered.map((app, i) => {
          const isConnected = app.id === 'markets'
            || (app.category === 'shipping' && activeCarriers.has(app.id))
            || (app.provider ? enabledProviders.has(app.provider) : false);
          const target = app.to ?? (app.provider ? `/admin/apps/integration/${app.provider}` : '#');
          return (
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
                      {app.logoUrl ? (
                        <img src={app.logoUrl} alt={app.name} className="w-6 h-6 object-contain" />
                      ) : (
                        app.icon
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-[var(--admin-text)] text-sm leading-tight truncate">{app.name}</h3>
                      <p className="text-[10px] uppercase tracking-wider font-bold text-[var(--admin-muted)] mt-0.5 capitalize">{app.category}</p>
                    </div>
                  </div>
                  {isConnected && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full whitespace-nowrap">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--admin-muted)] font-medium leading-relaxed flex-1">{app.description}</p>
                <Link
                  to={target}
                  className={[
                    'mt-4 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-extrabold transition-all',
                    isConnected
                      ? 'bg-[var(--admin-hover)] text-[var(--admin-text)] hover:bg-[#FF9800]/10 hover:text-[#FF9800]'
                      : 'bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-sm shadow-[#FF9800]/30 hover:from-[#E68A00]',
                  ].join(' ')}
                >
                  {isConnected
                    ? (<><SettingsIcon className="w-3.5 h-3.5" /> Configurer</>)
                    : (<><Plus className="w-3.5 h-3.5" /> {t('apps.connect')}</>)
                  }
                </Link>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
