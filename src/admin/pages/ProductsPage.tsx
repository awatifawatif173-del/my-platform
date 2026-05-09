import { useEffect, useState, useRef, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Package, Plus, Search, Trash2, Edit2, Star, X, Loader2, Wand2,
  Upload, Link2, Eye, AlertTriangle, Check,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useLocale } from '../contexts/LocaleContext';
import {
  fetchProducts, updateProductDB, deleteProductDB, insertProductDB,
  type Product,
} from '../data/db';
import { RichTextEditor } from '../components/RichTextEditor';
import { supabase } from '../../lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Color { name: string; hex: string; }
interface Upsell { label: string; quantity: number; price: number; }

interface ProductFormData {
  name: string;
  description: string;
  price: string;
  original_price: string;
  sku: string;
  status: 'active' | 'draft';
  type: 'physical' | 'digital';
  image: string;
  seo_title: string;
  seo_desc: string;
  seo_slug: string;
  has_colors: boolean;
  colors: Color[];
  has_sizes: boolean;
  sizes: string[];
  has_upsells: boolean;
  upsells: Upsell[];
  download_url: string;
}

type ModalMode = 'physical' | 'digital' | 'ai';

// ─── AI Product Generation (architecture ready for real API) ─────────────────

async function generateProductWithAI(image: string, url: string): Promise<Partial<ProductFormData>> {
  // Swap this mock for: POST /api/generate-product { image, url } → product JSON
  await new Promise((r) => setTimeout(r, 2000));

  const raw = url
    ? url.split('/').filter(Boolean).pop()?.replace(/[-_]/g, ' ') ?? 'Produit Premium'
    : 'Pack Éclat Naturel';
  const productName = raw.replace(/\b\w/g, (c) => c.toUpperCase());
  const slug = productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  return {
    name: productName,
    price: '24900',
    original_price: '35000',
    sku: `SKU-${Date.now().toString(36).toUpperCase()}`,
    seo_title: `${productName} | Cauri Shop`,
    seo_slug: slug,
    seo_desc: `Découvrez ${productName} — qualité premium, paiement à la livraison.`,
    image,
    description: `<div>
<h2>✨ Pourquoi ${productName} ?</h2>
<p>Formulé avec les meilleurs ingrédients naturels africains pour une efficacité prouvée.</p>
<h2>🌿 Ingrédients clés</h2>
<ul>
  <li><strong>Karité Bio</strong> — hydratation profonde 24h</li>
  <li><strong>Baobab</strong> — régénération cellulaire</li>
  <li><strong>Argan</strong> — éclat et souplesse</li>
</ul>
<h2>📦 Ce que vous recevez</h2>
<ul>
  <li>1× ${productName} (50 ml)</li>
  <li>Guide d'utilisation</li>
  <li>Garantie satisfait ou remboursé 30 jours</li>
</ul>
<p><strong>🛡 Paiement à la livraison · Livraison rapide · Retour gratuit</strong></p>
</div>`,
    has_upsells: true,
    upsells: [
      { label: 'Achetez 2 — Économisez 20%', quantity: 2, price: 42000 },
      { label: 'Pack Famille (3 unités)', quantity: 3, price: 59000 },
    ],
  };
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const emptyForm = (): ProductFormData => ({
  name: '', description: '', price: '', original_price: '', sku: '',
  status: 'active', type: 'physical', image: '',
  seo_title: '', seo_desc: '', seo_slug: '',
  has_colors: false, colors: [],
  has_sizes: false, sizes: [],
  has_upsells: false, upsells: [],
  download_url: '',
});

// ═══════════════════════════════════════════════════════════════════════════════
// ProductsPage
// ═══════════════════════════════════════════════════════════════════════════════

export function ProductsPage() {
  const { t } = useLocale();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [featuredIds, setFeaturedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetchProducts().then((p) => { setProducts(p); setLoading(false); });
    supabase.from('store_config').select('featured_product_ids').maybeSingle()
      .then(({ data }) => setFeaturedIds(data?.featured_product_ids ?? []));
  }, []);

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()),
  );

  function toggleSelect(id: string) {
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  async function handleBulkDelete() {
    if (!confirm(`Supprimer ${selected.size} produit(s) ?`)) return;
    await Promise.all([...selected].map(deleteProductDB));
    setProducts((p) => p.filter((x) => !selected.has(x.id)));
    setSelected(new Set());
  }

  async function toggleFeatured(id: string) {
    const next = featuredIds.includes(id)
      ? featuredIds.filter((x) => x !== id)
      : [...featuredIds, id];
    setFeaturedIds(next);
    await supabase.from('store_config').upsert({ id: 1, featured_product_ids: next }, { onConflict: 'id' });
  }

  async function handleDelete(id: string) {
    if (!confirm('Supprimer ce produit ?')) return;
    await deleteProductDB(id);
    setProducts((p) => p.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-violet-500/15 flex items-center justify-center">
            <Package className="w-5 h-5 text-violet-500" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">
              {t('nav.products')}
            </h2>
            <p className="text-xs text-[var(--admin-muted)] font-medium">
              {filtered.length} produit{filtered.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition"
            >
              <Trash2 className="w-3.5 h-3.5" /> Supprimer ({selected.size})
            </button>
          )}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher..."
              className="h-9 pl-8 pr-3 w-44 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 transition"
            />
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] active:scale-95 transition"
          >
            <Plus className="w-4 h-4" /> Ajouter
          </button>
        </div>
      </div>

      {/* Table */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3 text-[var(--admin-muted)]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm font-medium">{t('common.loading')}</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-[var(--admin-muted)]">
            <Package className="w-10 h-10 opacity-30" />
            <p className="text-sm font-medium">Aucun produit trouvé</p>
            <button onClick={() => setCreateOpen(true)} className="text-xs font-bold text-[#FF9800] hover:underline">
              Créer le premier produit
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <th className="w-10 p-3">
                    <input
                      type="checkbox"
                      onChange={(e) => setSelected(e.target.checked ? new Set(filtered.map((p) => p.id)) : new Set())}
                      className="rounded"
                    />
                  </th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">Produit</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] hidden sm:table-cell">Ventes</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">Prix</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] hidden md:table-cell">Statut</th>
                  <th className="p-3 text-right text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filtered.map((p) => {
                  const isFeatured = featuredIds.includes(p.id);
                  return (
                    <tr key={p.id} className="hover:bg-[var(--admin-hover)] transition-colors">
                      <td className="p-3">
                        <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleSelect(p.id)} className="rounded" />
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--admin-surface)] border border-[var(--admin-border)] shrink-0">
                            {p.image ? (
                              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[var(--admin-muted)]">
                                <Package className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[var(--admin-text)] text-sm truncate max-w-[180px]">{p.name}</p>
                            <p className="text-[10px] text-[var(--admin-muted)]">{p.sku || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 hidden sm:table-cell">
                        <span className="text-xs font-medium text-[var(--admin-text-soft)]">{p.sales ?? 0}</span>
                      </td>
                      <td className="p-3">
                        <span className="text-sm font-bold text-[var(--admin-text)]">
                          {Number(p.price).toLocaleString('fr-FR')} FCFA
                        </span>
                      </td>
                      <td className="p-3 hidden md:table-cell">
                        <span className={[
                          'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider',
                          p.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-[var(--admin-hover)] text-[var(--admin-muted)]',
                        ].join(' ')}>
                          {p.status === 'active' ? 'Actif' : 'Brouillon'}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => toggleFeatured(p.id)}
                            title={isFeatured ? 'Retirer des vedettes' : 'Mettre en vedette'}
                            className={['p-1.5 rounded-lg transition-all', isFeatured ? 'text-amber-400' : 'text-[var(--admin-muted)] hover:text-amber-400'].join(' ')}
                          >
                            <Star className={['w-3.5 h-3.5', isFeatured ? 'fill-current' : ''].join(' ')} />
                          </button>
                          <a
                            href={`/products/${(p as any).seo_slug || p.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Voir sur le store"
                            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </a>
                          <button
                            onClick={() => setEditProduct(p)}
                            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-all"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-red-500 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AnimatePresence>
        {createOpen && (
          <ProductModal
            title="Nouveau produit"
            onClose={() => setCreateOpen(false)}
            onSave={(p) => { setProducts((prev) => [p, ...prev]); setCreateOpen(false); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editProduct && (
          <ProductModal
            title="Modifier le produit"
            initial={editProduct}
            onClose={() => setEditProduct(null)}
            onSave={(p) => { setProducts((prev) => prev.map((x) => x.id === p.id ? p : x)); setEditProduct(null); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ProductModal — centered overlay, premium animated
// ═══════════════════════════════════════════════════════════════════════════════

function ProductModal({
  title, initial, onClose, onSave,
}: {
  title: string;
  initial?: Product;
  onClose: () => void;
  onSave: (p: Product) => void;
}) {
  const [mode, setMode] = useState<ModalMode>('physical');
  const [form, setForm] = useState<ProductFormData>(() => {
    if (initial) {
      const i = initial as any;
      return {
        name: i.name ?? '',
        description: i.description ?? '',
        price: String(i.price ?? ''),
        original_price: String(i.original_price ?? ''),
        sku: i.sku ?? '',
        status: i.status ?? 'active',
        type: i.type ?? 'physical',
        image: i.image ?? '',
        seo_title: i.seo_title ?? '',
        seo_desc: i.seo_desc ?? '',
        seo_slug: i.seo_slug ?? '',
        has_colors: !!(i.colors?.length),
        colors: i.colors ?? [],
        has_sizes: !!(i.sizes?.length),
        sizes: i.sizes ?? [],
        has_upsells: !!(i.upsells?.length),
        upsells: i.upsells ?? [],
        download_url: i.download_url ?? '',
      };
    }
    return emptyForm();
  });
  const [tab, setTab] = useState<'info' | 'variants' | 'seo'>('info');
  const [saving, setSaving] = useState(false);
  const [aiUrl, setAiUrl] = useState('');
  const [aiImage, setAiImage] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const imageFileRef = useRef<HTMLInputElement>(null);
  const aiImageFileRef = useRef<HTMLInputElement>(null);

  function set<K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleAiGenerate() {
    setAiGenerating(true);
    try {
      const result = await generateProductWithAI(aiImage, aiUrl);
      setForm((f) => ({ ...f, ...result }));
      setMode('physical');
      setTab('info');
    } finally {
      setAiGenerating(false);
    }
  }

  async function handleImageUpload(file: File) {
    set('image', await readFileAsBase64(file));
  }

  async function handleAiImageUpload(file: File) {
    setAiImage(await readFileAsBase64(file));
  }

  async function handleSave() {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const id = initial?.id ?? `prod_${Date.now()}`;
      const payload = {
        id,
        name: form.name,
        image: form.image,
        price: Number(form.price) || 0,
        original_price: Number(form.original_price) || 0,
        status: form.status,
        type: form.type,
        sku: form.sku,
        description: form.description,
        seo_title: form.seo_title,
        seo_desc: form.seo_desc,
        seo_slug: form.seo_slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        colors: form.has_colors ? form.colors : [],
        sizes: form.has_sizes ? form.sizes : [],
        upsells: form.has_upsells ? form.upsells : [],
        download_url: form.type === 'digital' ? form.download_url : '',
        sales: initial?.sales ?? 0,
        views: initial?.views ?? 0,
      };
      if (initial) {
        await updateProductDB(id, payload as any);
      } else {
        await insertProductDB(payload as any);
      }
      onSave(payload as unknown as Product);
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl bg-[var(--admin-card)] border border-[var(--admin-border)] shadow-2xl flex flex-col"
        initial={{ opacity: 0, scale: 0.93, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 24 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)] shrink-0">
          <h3 className="text-base font-extrabold text-[var(--admin-text)]">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode selector — create only */}
        {!initial && (
          <div className="flex gap-1.5 px-5 pt-4 shrink-0">
            {([
              { key: 'physical' as const, label: '📦 Physique' },
              { key: 'digital' as const, label: '💾 Digital' },
              { key: 'ai' as const, label: '✨ Générer avec IA' },
            ]).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setMode(key)}
                className={[
                  'flex-1 py-2 rounded-xl text-xs font-extrabold transition border',
                  mode === key
                    ? 'bg-[#FF9800] text-white border-transparent shadow-sm shadow-[#FF9800]/30'
                    : 'border-[var(--admin-border)] text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)]',
                ].join(' ')}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* ── AI panel ── */}
        {mode === 'ai' ? (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            <div className="rounded-xl bg-gradient-to-br from-violet-500/10 to-[#FF9800]/10 border border-violet-500/20 p-4">
              <p className="text-sm font-extrabold text-[var(--admin-text)] mb-1">✨ Génération IA de page produit</p>
              <p className="text-xs text-[var(--admin-muted)]">
                Uploadez une image et/ou collez un URL. L'IA génère titre, prix et description HTML structurée complète.
              </p>
            </div>

            <Field label="Image du produit (depuis votre PC)">
              <div
                onClick={() => aiImageFileRef.current?.click()}
                className="border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 rounded-xl p-6 cursor-pointer transition-colors text-center"
              >
                {aiImage ? (
                  <div className="relative inline-block">
                    <img src={aiImage} alt="preview" className="max-h-40 mx-auto rounded-lg object-contain" />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setAiImage(''); }}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 mx-auto text-[var(--admin-muted)] mb-2" />
                    <p className="text-xs text-[var(--admin-muted)] font-medium">Cliquez pour uploader</p>
                    <p className="text-[10px] text-[var(--admin-muted)] mt-0.5">JPG, PNG, WEBP</p>
                  </>
                )}
              </div>
              <input ref={aiImageFileRef} type="file" accept="image/*" className="hidden"
                onChange={async (e) => { const f = e.target.files?.[0]; if (f) await handleAiImageUpload(f); e.target.value = ''; }} />
            </Field>

            <Field label="URL du produit (Shopify, AliExpress, Amazon…)">
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
                <input type="url" value={aiUrl} onChange={(e) => setAiUrl(e.target.value)}
                  placeholder="https://..." className="admin-input pl-9" />
              </div>
            </Field>

            {!aiImage && !aiUrl && (
              <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-500/10 rounded-xl p-3">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Fournissez au moins une image ou un URL.
              </div>
            )}

            <button
              onClick={handleAiGenerate}
              disabled={aiGenerating || (!aiImage && !aiUrl)}
              className="w-full py-3 rounded-xl text-sm font-extrabold bg-gradient-to-br from-violet-500 to-[#FF9800] text-white shadow-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition"
            >
              {aiGenerating
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Génération en cours…</>
                : <><Wand2 className="w-4 h-4" /> Générer la page produit</>
              }
            </button>
          </div>
        ) : (
          /* ── Physical / Digital form ── */
          <>
            {/* Tabs */}
            <div className="flex gap-0 px-5 pt-3 border-b border-[var(--admin-border)] shrink-0">
              {([
                { key: 'info' as const, label: 'Infos' },
                { key: 'variants' as const, label: 'Variantes & Upsells' },
                { key: 'seo' as const, label: 'SEO' },
              ]).map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={[
                    'px-3 pb-2 text-xs font-extrabold border-b-2 transition-colors -mb-px mr-1',
                    tab === key
                      ? 'border-[#FF9800] text-[#FF9800]'
                      : 'border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {tab === 'info' && (
                <div className="space-y-4">
                  {/* Image upload */}
                  <Field label="Image principale (depuis votre PC)">
                    <div
                      onClick={() => imageFileRef.current?.click()}
                      className="border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 rounded-xl p-4 cursor-pointer transition-colors"
                    >
                      {form.image ? (
                        <div className="flex items-center gap-3">
                          <img src={form.image} alt="preview" className="w-16 h-16 rounded-xl object-cover" />
                          <div>
                            <p className="text-xs font-bold text-[var(--admin-text)]">Image chargée</p>
                            <button type="button" onClick={(e) => { e.stopPropagation(); set('image', ''); }}
                              className="text-[10px] text-red-500 hover:underline mt-0.5">Supprimer</button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-[var(--admin-surface)] flex items-center justify-center">
                            <Upload className="w-5 h-5 text-[var(--admin-muted)]" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[var(--admin-text)]">Uploader depuis votre PC</p>
                            <p className="text-[10px] text-[var(--admin-muted)]">JPG, PNG, WEBP</p>
                          </div>
                        </div>
                      )}
                    </div>
                    <input ref={imageFileRef} type="file" accept="image/*" className="hidden"
                      onChange={async (e) => { const f = e.target.files?.[0]; if (f) await handleImageUpload(f); e.target.value = ''; }} />
                  </Field>

                  <Field label="Nom du produit">
                    <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)}
                      placeholder="Ex: Pack Éclat Naturel" className="admin-input" />
                  </Field>

                  <Field label="Description (éditeur riche)">
                    <RichTextEditor
                      value={form.description}
                      onChange={(v) => set('description', v)}
                      placeholder="Décrivez votre produit — images, vidéos, HTML…"
                    />
                  </Field>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Prix (FCFA)">
                      <input type="number" value={form.price} onChange={(e) => set('price', e.target.value)}
                        placeholder="24900" className="admin-input" />
                    </Field>
                    <Field label="Prix barré (FCFA)">
                      <input type="number" value={form.original_price} onChange={(e) => set('original_price', e.target.value)}
                        placeholder="35000" className="admin-input" />
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="SKU">
                      <input type="text" value={form.sku} onChange={(e) => set('sku', e.target.value)}
                        placeholder="SKU-001" className="admin-input" />
                    </Field>
                    <Field label="Statut">
                      <select value={form.status} onChange={(e) => set('status', e.target.value as 'active' | 'draft')} className="admin-input">
                        <option value="active">Actif</option>
                        <option value="draft">Brouillon</option>
                      </select>
                    </Field>
                  </div>

                  {form.type === 'digital' && (
                    <Field label="Lien de téléchargement">
                      <input type="url" value={form.download_url} onChange={(e) => set('download_url', e.target.value)}
                        placeholder="https://..." className="admin-input" />
                    </Field>
                  )}
                </div>
              )}

              {tab === 'variants' && (
                <div className="space-y-4">
                  <VariantSection label="Couleurs" emoji="🎨" enabled={form.has_colors} onToggle={(v) => set('has_colors', v)}>
                    <div className="space-y-2">
                      {form.colors.map((c, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input
                            type="color"
                            value={c.hex}
                            onChange={(e) => { const n = [...form.colors]; n[i] = { ...n[i], hex: e.target.value }; set('colors', n); }}
                            className="w-8 h-8 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                          />
                          <input
                            type="text"
                            value={c.name}
                            onChange={(e) => { const n = [...form.colors]; n[i] = { ...n[i], name: e.target.value }; set('colors', n); }}
                            placeholder="Ex: Noir" className="admin-input flex-1 text-xs"
                          />
                          <button onClick={() => set('colors', form.colors.filter((_, j) => j !== i))}
                            className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg transition">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <button onClick={() => set('colors', [...form.colors, { name: '', hex: '#FF9800' }])}
                        className="text-xs font-bold text-[#FF9800] hover:underline">+ Ajouter une couleur</button>
                    </div>
                  </VariantSection>

                  <VariantSection label="Tailles" emoji="📐" enabled={form.has_sizes} onToggle={(v) => set('has_sizes', v)}>
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {form.sizes.map((s, i) => (
                          <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-xs font-bold text-[var(--admin-text)]">
                            {s}
                            <button onClick={() => set('sizes', form.sizes.filter((_, j) => j !== i))} className="text-[var(--admin-muted)] hover:text-red-500 ml-0.5">
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <SizeInput onAdd={(s) => set('sizes', [...form.sizes, s])} />
                    </div>
                  </VariantSection>

                  <VariantSection label="Offres Upsell" emoji="🚀" enabled={form.has_upsells} onToggle={(v) => set('has_upsells', v)}>
                    <div className="space-y-2">
                      {form.upsells.map((u, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input
                            type="text" value={u.label}
                            onChange={(e) => { const n = [...form.upsells]; n[i] = { ...n[i], label: e.target.value }; set('upsells', n); }}
                            placeholder="Ex: Achetez 2 — économisez 20%" className="admin-input flex-1 text-xs"
                          />
                          <input
                            type="number" value={u.quantity}
                            onChange={(e) => { const n = [...form.upsells]; n[i] = { ...n[i], quantity: Number(e.target.value) }; set('upsells', n); }}
                            placeholder="Qté" className="admin-input w-16 text-xs"
                          />
                          <input
                            type="number" value={u.price}
                            onChange={(e) => { const n = [...form.upsells]; n[i] = { ...n[i], price: Number(e.target.value) }; set('upsells', n); }}
                            placeholder="FCFA" className="admin-input w-24 text-xs"
                          />
                          <button onClick={() => set('upsells', form.upsells.filter((_, j) => j !== i))}
                            className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg transition">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <button onClick={() => set('upsells', [...form.upsells, { label: '', quantity: 2, price: 0 }])}
                        className="text-xs font-bold text-[#FF9800] hover:underline">+ Ajouter une offre</button>
                    </div>
                  </VariantSection>
                </div>
              )}

              {tab === 'seo' && (
                <div className="space-y-3">
                  <Field label="Meta title">
                    <input type="text" value={form.seo_title} onChange={(e) => set('seo_title', e.target.value)}
                      placeholder="Titre SEO" className="admin-input" />
                  </Field>
                  <Field label="Meta description">
                    <textarea value={form.seo_desc} onChange={(e) => set('seo_desc', e.target.value)}
                      rows={3} placeholder="Description SEO…" className="admin-input resize-none" />
                  </Field>
                  <Field label="Slug URL">
                    <input type="text" value={form.seo_slug} onChange={(e) => set('seo_slug', e.target.value)}
                      placeholder="mon-produit" className="admin-input" />
                  </Field>
                  {(form.seo_slug || form.name) && (
                    <div className="rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-3 text-xs">
                      <p className="text-[#1a73e8] font-medium truncate">
                        caurishop.com/products/{form.seo_slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}
                      </p>
                      <p className="text-[var(--admin-text)] font-bold mt-0.5">{form.seo_title || form.name}</p>
                      <p className="text-[var(--admin-muted)] mt-0.5 line-clamp-2">{form.seo_desc}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] shrink-0">
              <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-bold text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)] transition">
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.name.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] disabled:opacity-60 active:scale-95 transition"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {saving ? 'Sauvegarde…' : 'Enregistrer'}
              </button>
            </div>
          </>
        )}
      </motion.div>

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
    </motion.div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function VariantSection({
  label, emoji, enabled, onToggle, children,
}: { label: string; emoji: string; enabled: boolean; onToggle: (v: boolean) => void; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-[var(--admin-surface)]">
        <span className="text-sm font-extrabold text-[var(--admin-text)]">{emoji} {label}</span>
        <ToggleSwitch enabled={enabled} onToggle={onToggle} />
      </div>
      <AnimatePresence>
        {enabled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-3 border-t border-[var(--admin-border)]">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ToggleSwitch({ enabled, onToggle }: { enabled: boolean; onToggle: (v: boolean) => void }) {
  return (
    <span
      role="switch"
      aria-checked={enabled}
      onClick={() => onToggle(!enabled)}
      className={['w-10 h-5 rounded-full relative cursor-pointer transition-colors', enabled ? 'bg-[#FF9800]' : 'bg-[var(--admin-border)]'].join(' ')}
    >
      <span className={['absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all', enabled ? 'left-[22px]' : 'left-0.5'].join(' ')} />
    </span>
  );
}

function SizeInput({ onAdd }: { onAdd: (s: string) => void }) {
  const [val, setVal] = useState('');
  return (
    <div className="flex gap-2">
      <input
        type="text" value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && val.trim()) { onAdd(val.trim()); setVal(''); e.preventDefault(); } }}
        placeholder="XS, S, M… (Entrée pour valider)"
        className="admin-input text-xs flex-1"
      />
      <button
        onClick={() => { if (val.trim()) { onAdd(val.trim()); setVal(''); } }}
        className="px-3 py-1.5 rounded-xl bg-[#FF9800]/10 text-[#FF9800] text-xs font-bold hover:bg-[#FF9800]/20 transition"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
