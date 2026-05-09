import { useEffect, useState, useRef, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Store, Save, Loader2, Check, Upload, Trash2, Plus, X,
  Monitor, Smartphone, Globe, Phone, Image as ImageIcon,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { supabase } from '../../lib/supabase';
import { fetchProducts, type Product } from '../data/db';
import { useLocale } from '../contexts/LocaleContext';

// ─── Types ───────────────────────────────────────────────────────────────────

interface StoreConfig {
  store_name: string;
  store_desc: string;
  logo_url: string;
  whatsapp: string;
  instagram: string;
  email: string;
  hero_title: string;
  hero_subtitle: string;
  desktop_slider_images: string[];
  mobile_slider_images: string[];
  featured_product_ids: string[];
}

const DEFAULT_CONFIG: StoreConfig = {
  store_name: 'Cauri Shop',
  store_desc: "L'Excellence Africaine. Produits premium sélectionnés.",
  logo_url: '',
  whatsapp: '',
  instagram: '',
  email: '',
  hero_title: 'L\'Excellence Africaine',
  hero_subtitle: 'Produits premium. Paiement à la livraison.',
  desktop_slider_images: [],
  mobile_slider_images: [],
  featured_product_ids: [],
};

type Tab = 'general' | 'hero' | 'contact';
type SliderType = 'desktop' | 'mobile';

// ─── Image upload helper ──────────────────────────────────────────────────────

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// StorePage
// ═══════════════════════════════════════════════════════════════════════════════

export function StorePage() {
  const { t } = useLocale();
  const [config, setConfig] = useState<StoreConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<Tab>('general');
  const [sliderTab, setSliderTab] = useState<SliderType>('desktop');
  const [products, setProducts] = useState<Product[]>([]);

  const desktopFileRef = useRef<HTMLInputElement>(null);
  const mobileFileRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      supabase.from('store_config').select('*').maybeSingle(),
      fetchProducts(),
    ]).then(([{ data }, prods]) => {
      if (data) {
        setConfig({
          ...DEFAULT_CONFIG,
          ...data,
          desktop_slider_images: Array.isArray(data.desktop_slider_images) ? data.desktop_slider_images : [],
          mobile_slider_images: Array.isArray(data.mobile_slider_images) ? data.mobile_slider_images
            : Array.isArray(data.hero_images) ? data.hero_images : [],
          featured_product_ids: Array.isArray(data.featured_product_ids) ? data.featured_product_ids : [],
        });
      }
      setProducts(prods);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  function update<K extends keyof StoreConfig>(key: K, value: StoreConfig[K]) {
    setConfig((c) => ({ ...c, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await supabase.from('store_config').upsert({ id: 1, ...config }, { onConflict: 'id' });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  async function addSliderImage(type: SliderType, file: File) {
    const b64 = await readFileAsBase64(file);
    const key = type === 'desktop' ? 'desktop_slider_images' : 'mobile_slider_images';
    update(key, [...config[key], b64]);
  }

  function removeSliderImage(type: SliderType, idx: number) {
    const key = type === 'desktop' ? 'desktop_slider_images' : 'mobile_slider_images';
    update(key, config[key].filter((_, i) => i !== idx));
  }

  async function handleLogoUpload(file: File) {
    update('logo_url', await readFileAsBase64(file));
  }

  function toggleFeatured(id: string) {
    const ids = config.featured_product_ids;
    update('featured_product_ids', ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  }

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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 flex items-center justify-center">
            <Store className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">
              {t('store.title')}
            </h2>
            <p className="text-xs text-[var(--admin-muted)] font-medium">{t('store.subtitle')}</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] disabled:opacity-70 active:scale-95 transition"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saving ? 'Sauvegarde…' : saved ? 'Sauvegardé !' : 'Enregistrer'}
        </button>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-[var(--admin-border)]">
        {([
          { key: 'general' as Tab, label: '⚙️ Général' },
          { key: 'hero' as Tab, label: '🖼 Hero & Sliders' },
          { key: 'contact' as Tab, label: '📞 Contact & Réseaux' },
        ]).map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={[
              'px-4 py-2 text-sm font-extrabold border-b-2 transition-colors -mb-px',
              tab === key
                ? 'border-[#FF9800] text-[#FF9800]'
                : 'border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── GENERAL TAB ── */}
      {tab === 'general' && (
        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-4">Identité du store</h3>
            <div className="space-y-3">
              {/* Logo upload */}
              <Field label="Logo (depuis votre PC)">
                <div
                  onClick={() => logoFileRef.current?.click()}
                  className="border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 rounded-xl p-4 cursor-pointer transition-colors"
                >
                  {config.logo_url ? (
                    <div className="flex items-center gap-3">
                      <img src={config.logo_url} alt="logo" className="h-12 object-contain rounded-lg" />
                      <div>
                        <p className="text-xs font-bold text-[var(--admin-text)]">Logo chargé</p>
                        <button type="button" onClick={(e) => { e.stopPropagation(); update('logo_url', ''); }}
                          className="text-[10px] text-red-500 hover:underline">Supprimer</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[var(--admin-surface)] flex items-center justify-center">
                        <ImageIcon className="w-5 h-5 text-[var(--admin-muted)]" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[var(--admin-text)]">Uploader le logo</p>
                        <p className="text-[10px] text-[var(--admin-muted)]">JPG, PNG, SVG</p>
                      </div>
                    </div>
                  )}
                </div>
                <input ref={logoFileRef} type="file" accept="image/*" className="hidden"
                  onChange={async (e) => { const f = e.target.files?.[0]; if (f) await handleLogoUpload(f); e.target.value = ''; }} />
              </Field>

              <Field label="Nom du store">
                <input type="text" value={config.store_name} onChange={(e) => update('store_name', e.target.value)}
                  className="admin-input" />
              </Field>
              <Field label="Description">
                <textarea value={config.store_desc} onChange={(e) => update('store_desc', e.target.value)}
                  rows={2} className="admin-input resize-none" />
              </Field>
            </div>
          </Card>

          {/* Featured products */}
          <Card>
            <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-1">Produits en vedette</h3>
            <p className="text-xs text-[var(--admin-muted)] mb-4">
              Ces produits apparaissent en priorité sur la page d'accueil.
            </p>
            {products.length === 0 ? (
              <p className="text-xs text-[var(--admin-muted)]">Aucun produit. Créez-en depuis la page Produits.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {products.map((p) => {
                  const active = config.featured_product_ids.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => toggleFeatured(p.id)}
                      className={[
                        'flex items-center gap-2 p-2 rounded-xl border text-left transition-all',
                        active
                          ? 'border-[#FF9800] bg-[#FF9800]/10'
                          : 'border-[var(--admin-border)] hover:bg-[var(--admin-hover)]',
                      ].join(' ')}
                    >
                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-[var(--admin-surface)] shrink-0">
                        {p.image
                          ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-[var(--admin-muted)]"><ImageIcon className="w-3.5 h-3.5" /></div>
                        }
                      </div>
                      <p className="text-[11px] font-bold text-[var(--admin-text)] truncate flex-1">{p.name}</p>
                      {active && <Check className="w-3.5 h-3.5 text-[#FF9800] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ── HERO & SLIDERS TAB ── */}
      {tab === 'hero' && (
        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-4">Texte du Hero</h3>
            <div className="space-y-3">
              <Field label="Titre principal">
                <input type="text" value={config.hero_title} onChange={(e) => update('hero_title', e.target.value)} className="admin-input" />
              </Field>
              <Field label="Sous-titre">
                <input type="text" value={config.hero_subtitle} onChange={(e) => update('hero_subtitle', e.target.value)} className="admin-input" />
              </Field>
            </div>
          </Card>

          {/* Desktop / Mobile slider tabs */}
          <Card className="p-0">
            <div className="flex items-center gap-0 border-b border-[var(--admin-border)] px-4 pt-3">
              <h3 className="text-sm font-extrabold text-[var(--admin-text)] flex-1">Images du Slider</h3>
              <div className="flex gap-1">
                {([
                  { key: 'desktop' as SliderType, label: 'Desktop', icon: <Monitor className="w-3.5 h-3.5" /> },
                  { key: 'mobile' as SliderType, label: 'Mobile', icon: <Smartphone className="w-3.5 h-3.5" /> },
                ]).map(({ key, label, icon }) => (
                  <button
                    key={key}
                    onClick={() => setSliderTab(key)}
                    className={[
                      'flex items-center gap-1.5 px-3 py-1.5 mb-3 rounded-lg text-xs font-extrabold border transition',
                      sliderTab === key
                        ? 'bg-[#FF9800] text-white border-transparent'
                        : 'border-[var(--admin-border)] text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)]',
                    ].join(' ')}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 space-y-3">
              {/* Slider type hint */}
              <div className="flex items-center gap-2 text-xs text-[var(--admin-muted)] bg-[var(--admin-surface)] rounded-xl p-3">
                {sliderTab === 'desktop'
                  ? <><Monitor className="w-4 h-4 shrink-0" /> Images affichées sur écrans &ge; 768px (PC, tablette landscape).</>
                  : <><Smartphone className="w-4 h-4 shrink-0" /> Images affichées sur mobile (portrait, &lt; 768px).</>
                }
              </div>

              {/* Current images */}
              <SliderImageGrid
                images={sliderTab === 'desktop' ? config.desktop_slider_images : config.mobile_slider_images}
                onRemove={(i) => removeSliderImage(sliderTab, i)}
              />

              {/* Upload zone */}
              <div
                onClick={() => sliderTab === 'desktop' ? desktopFileRef.current?.click() : mobileFileRef.current?.click()}
                className="border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 rounded-xl p-6 cursor-pointer transition-colors text-center"
              >
                <Upload className="w-7 h-7 mx-auto text-[var(--admin-muted)] mb-2" />
                <p className="text-xs font-bold text-[var(--admin-text)]">
                  Ajouter une image {sliderTab === 'desktop' ? 'Desktop' : 'Mobile'}
                </p>
                <p className="text-[10px] text-[var(--admin-muted)] mt-0.5">JPG, PNG, WEBP — upload depuis votre PC</p>
              </div>

              <input
                ref={desktopFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => { const f = e.target.files?.[0]; if (f) await addSliderImage('desktop', f); e.target.value = ''; }}
              />
              <input
                ref={mobileFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => { const f = e.target.files?.[0]; if (f) await addSliderImage('mobile', f); e.target.value = ''; }}
              />
            </div>
          </Card>
        </div>
      )}

      {/* ── CONTACT TAB ── */}
      {tab === 'contact' && (
        <Card>
          <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-1">Contact & Réseaux sociaux</h3>
          <p className="text-xs text-[var(--admin-muted)] mb-4">
            Ces informations s'affichent dans le footer et les boutons de contact du store.
          </p>
          <div className="space-y-3">
            <Field label="WhatsApp (numéro international)">
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
                <input
                  type="tel"
                  value={config.whatsapp}
                  onChange={(e) => update('whatsapp', e.target.value)}
                  placeholder="+212 6 00 00 00 00"
                  className="admin-input pl-9"
                />
              </div>
              <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                Ex: +2120600000000 — utilisé pour le bouton WhatsApp et les liens wa.me/
              </p>
            </Field>

            <Field label="Instagram (handle sans @)">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] text-sm font-bold">@</span>
                <input
                  type="text"
                  value={config.instagram}
                  onChange={(e) => update('instagram', e.target.value)}
                  placeholder="caurishop"
                  className="admin-input pl-7"
                />
              </div>
            </Field>

            <Field label="Email de contact">
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
                <input
                  type="email"
                  value={config.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="contact@caurishop.com"
                  className="admin-input pl-9"
                />
              </div>
            </Field>

            {/* Live preview */}
            <div className="rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-3 space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-2">Aperçu footer</p>
              {config.whatsapp && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-green-500">●</span>
                  <span className="text-[var(--admin-text)]">WhatsApp: wa.me/{config.whatsapp.replace(/[^0-9]/g, '')}</span>
                </div>
              )}
              {config.instagram && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-pink-500">●</span>
                  <span className="text-[var(--admin-text)]">Instagram: instagram.com/{config.instagram}</span>
                </div>
              )}
              {config.email && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-blue-500">●</span>
                  <span className="text-[var(--admin-text)]">Email: {config.email}</span>
                </div>
              )}
              {!config.whatsapp && !config.instagram && !config.email && (
                <p className="text-xs text-[var(--admin-muted)] italic">Renseignez au moins un contact.</p>
              )}
            </div>
          </div>
        </Card>
      )}

      <style>{`
        .admin-input {
          width: 100%;
          padding: 0.5rem 0.75rem;
          border-radius: 0.75rem;
          background: var(--admin-input);
          border: 1px solid var(--admin-border);
          color: var(--admin-text);
          font-size: 0.875rem;
          outline: none;
          transition: border-color 0.15s;
        }
        .admin-input:focus {
          border-color: rgba(255,152,0,0.5);
          box-shadow: 0 0 0 3px rgba(255,152,0,0.12);
        }
      `}</style>
    </div>
  );
}

// ─── Helper components ─────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function SliderImageGrid({ images, onRemove }: { images: string[]; onRemove: (i: number) => void }) {
  if (images.length === 0) {
    return (
      <div className="text-center py-4 text-xs text-[var(--admin-muted)]">
        Aucune image — uploadez-en ci-dessous.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {images.map((src, i) => (
        <motion.div
          key={i}
          layout
          className="relative group rounded-xl overflow-hidden border border-[var(--admin-border)] aspect-video bg-[var(--admin-surface)]"
        >
          <img src={src} alt={`Slide ${i + 1}`} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button
              onClick={() => onRemove(i)}
              className="bg-red-500 text-white rounded-full p-1.5 shadow-lg hover:bg-red-600 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="absolute bottom-1.5 left-1.5 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
            {i + 1}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
