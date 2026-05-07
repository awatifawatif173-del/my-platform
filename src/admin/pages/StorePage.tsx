import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, Globe, ImagePlus, Loader2, Palette, Phone, Save, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { supabase } from '../../lib/supabase';
import { useLocale } from '../contexts/LocaleContext';
import { fetchProducts } from '../data/db';
import type { AdminProduct } from '../data/mock';

interface StoreConfig {
  store_name: string;
  store_desc: string;
  logo_url: string;
  whatsapp: string;
  instagram: string;
  email: string;
  hero_title: string;
  hero_subtitle: string;
  hero_images: string[];
  featured_product_ids: string[];
}

const DEFAULT_CONFIG: StoreConfig = {
  store_name: 'Cauri Shop',
  store_desc: 'Votre boutique en ligne premium.',
  logo_url: '',
  whatsapp: '',
  instagram: '',
  email: '',
  hero_title: 'Découvrez nos produits',
  hero_subtitle: 'Livraison rapide · Qualité garantie',
  hero_images: [],
  featured_product_ids: [],
};

type Tab = 'general' | 'hero' | 'contact';

export function StorePage() {
  const { t } = useLocale();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [config, setConfig] = useState<StoreConfig>(DEFAULT_CONFIG);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [tab, setTab] = useState<Tab>('general');
  const [newImageUrl, setNewImageUrl] = useState('');

  useEffect(() => {
    Promise.all([
      supabase.from('store_config').select('*').maybeSingle(),
      fetchProducts(),
    ]).then(([{ data }, prods]) => {
      if (data) {
        setConfig({
          ...DEFAULT_CONFIG,
          ...data,
          hero_images: Array.isArray(data.hero_images) ? data.hero_images : [],
          featured_product_ids: Array.isArray(data.featured_product_ids) ? data.featured_product_ids : [],
        });
      }
      setProducts(prods as AdminProduct[]);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  function update<K extends keyof StoreConfig>(key: K, val: StoreConfig[K]) {
    setConfig((c) => ({ ...c, [key]: val }));
    setSaved(false);
  }

  function addHeroImage() {
    if (!newImageUrl.trim()) return;
    update('hero_images', [...config.hero_images, newImageUrl.trim()]);
    setNewImageUrl('');
  }

  function removeHeroImage(idx: number) {
    update('hero_images', config.hero_images.filter((_, i) => i !== idx));
  }

  function toggleFeatured(id: string) {
    const ids = config.featured_product_ids;
    update('featured_product_ids', ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const { error } = await supabase.from('store_config').upsert(config, { onConflict: 'store_name' });
      if (error) throw error;
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      console.error('[StorePage] save error', e);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-[var(--admin-muted)]">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-sm font-medium">{t('common.loading')}</span>
      </div>
    );
  }

  const TABS: { id: Tab; label: string; icon: typeof Palette }[] = [
    { id: 'general', label: t('store.general'), icon: Palette },
    { id: 'hero', label: t('store.hero'), icon: ImagePlus },
    { id: 'contact', label: t('store.contact'), icon: Phone },
  ];

  return (
    <div className="space-y-5">
      <Link to="/admin/apps" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF9800] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> {t('store.back')}
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FF9800]/15 flex items-center justify-center">
            <Globe className="w-5 h-5 text-[#FF9800]" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{t('store.title')}</h2>
            <p className="text-xs text-[var(--admin-muted)] font-medium">{t('store.subtitle')}</p>
          </div>
        </div>
        <motion.button
          onClick={handleSave}
          disabled={saving}
          whileTap={{ scale: 0.97 }}
          className={[
            'inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold shadow-md transition-all',
            saved
              ? 'bg-emerald-500 text-white shadow-emerald-500/30'
              : 'bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-[#FF9800]/30 hover:from-[#E68A00]',
          ].join(' ')}
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saving ? t('common.loading') : saved ? t('store.saved') : t('common.save')}
        </motion.button>
      </div>

      {/* Tab selector */}
      <div className="flex gap-1 p-1 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={[
              'relative flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors',
              tab === id ? 'text-[#FF9800]' : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)]',
            ].join(' ')}
          >
            {tab === id && (
              <motion.span
                layoutId="store-tab-bg"
                className="absolute inset-0 rounded-xl bg-[#FF9800]/10"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <Icon className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">{label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          {tab === 'general' && (
            <>
              <Card>
                <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-4">Informations générales</h3>
                <div className="space-y-4">
                  <Field label={t('store.storeName')}>
                    <input className="admin-input" value={config.store_name} onChange={(e) => update('store_name', e.target.value)} />
                  </Field>
                  <Field label={t('store.storeDesc')}>
                    <textarea className="admin-input h-20 resize-none" value={config.store_desc} onChange={(e) => update('store_desc', e.target.value)} />
                  </Field>
                  <Field label={t('store.logo')}>
                    <input className="admin-input" value={config.logo_url} onChange={(e) => update('logo_url', e.target.value)} placeholder="https://…" />
                    {config.logo_url && (
                      <img src={config.logo_url} alt="Logo preview" className="mt-2 h-12 object-contain rounded-lg bg-[var(--admin-hover)] p-2" />
                    )}
                  </Field>
                </div>
              </Card>

              {/* Featured products */}
              <Card>
                <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-1">{t('store.featuredTitle')}</h3>
                <p className="text-xs text-[var(--admin-muted)] mb-4">{t('store.featuredDesc')}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {products.map((p) => {
                    const isFeatured = config.featured_product_ids.includes(p.id);
                    return (
                      <motion.button
                        key={p.id}
                        onClick={() => toggleFeatured(p.id)}
                        whileTap={{ scale: 0.97 }}
                        className={[
                          'relative rounded-xl overflow-hidden border-2 transition-all text-left',
                          isFeatured ? 'border-[#FF9800] shadow-sm shadow-[#FF9800]/30' : 'border-[var(--admin-border)] hover:border-[var(--admin-muted)]',
                        ].join(' ')}
                      >
                        <img src={p.image} alt={p.name} className="w-full aspect-square object-cover" />
                        {isFeatured && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#FF9800] flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" strokeWidth={3} />
                          </span>
                        )}
                        <div className="p-2">
                          <p className="text-[11px] font-bold text-[var(--admin-text)] truncate">{p.name}</p>
                          <p className="text-[10px] text-[var(--admin-muted)]">{p.price.toLocaleString('fr-FR')} FCFA</p>
                        </div>
                      </motion.button>
                    );
                  })}
                  {products.length === 0 && (
                    <p className="col-span-full text-xs text-[var(--admin-muted)] text-center py-6">{t('common.noData')}</p>
                  )}
                </div>
              </Card>
            </>
          )}

          {tab === 'hero' && (
            <Card>
              <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-4">Hero & Slider</h3>
              <div className="space-y-4">
                <Field label={t('store.heroTitle')}>
                  <input className="admin-input" value={config.hero_title} onChange={(e) => update('hero_title', e.target.value)} />
                </Field>
                <Field label={t('store.heroSubtitle')}>
                  <input className="admin-input" value={config.hero_subtitle} onChange={(e) => update('hero_subtitle', e.target.value)} />
                </Field>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-2">{t('store.heroImages')}</p>
                  <div className="flex gap-2 mb-3">
                    <input
                      className="admin-input flex-1"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="https://…"
                      onKeyDown={(e) => { if (e.key === 'Enter') addHeroImage(); }}
                    />
                    <button
                      onClick={addHeroImage}
                      className="px-4 py-2 rounded-xl bg-[#FF9800] text-white text-xs font-bold hover:bg-[#E68A00] transition"
                    >
                      {t('store.addImage')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <AnimatePresence>
                      {config.hero_images.map((url, i) => (
                        <motion.div
                          key={url + i}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="relative group rounded-xl overflow-hidden border border-[var(--admin-border)] aspect-video bg-[var(--admin-hover)]"
                        >
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          <button
                            onClick={() => removeHeroImage(i)}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                          <span className="absolute bottom-1.5 left-1.5 text-[9px] font-bold text-white bg-black/50 px-1.5 py-0.5 rounded-md">#{i + 1}</span>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {tab === 'contact' && (
            <Card>
              <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-4">Contact & Réseaux sociaux</h3>
              <div className="space-y-4">
                <Field label={t('store.whatsapp')}>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">💬</span>
                    <input className="admin-input flex-1" value={config.whatsapp} onChange={(e) => update('whatsapp', e.target.value)} placeholder="+212 6 00 00 00 00" />
                  </div>
                </Field>
                <Field label={t('store.instagram')}>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">📸</span>
                    <input className="admin-input flex-1" value={config.instagram} onChange={(e) => update('instagram', e.target.value)} placeholder="@votre_boutique" />
                  </div>
                </Field>
                <Field label={t('store.email')}>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">✉️</span>
                    <input className="admin-input flex-1" type="email" value={config.email} onChange={(e) => update('email', e.target.value)} placeholder="contact@votre-boutique.com" />
                  </div>
                </Field>
              </div>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <style>{`.admin-input { width: 100%; padding: 0.625rem 0.875rem; border-radius: 0.75rem; background: var(--admin-input); border: 1px solid var(--admin-border); color: var(--admin-text); font-size: 0.875rem; outline: none; transition: border-color 0.15s; } .admin-input:focus { border-color: rgba(255,152,0,0.5); box-shadow: 0 0 0 4px rgba(255,152,0,0.12); }`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{label}</span>
      {children}
    </label>
  );
}
