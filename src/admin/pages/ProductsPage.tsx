import { useEffect, useState, useRef, ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Package, Plus, Search, Trash2, Edit2, Star, X, Loader2, Wand2,
  Upload, Link2, Eye, AlertTriangle, Check, Filter, Copy, Megaphone,
  Settings, ArrowLeft, Sparkles, KeyRound, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useLocale } from '../contexts/LocaleContext';
import {
  fetchProducts, fetchProductById, updateProductDB, deleteProductDB, insertProductDB,
  fetchProductEngagement, type Product, type ProductEngagement,
} from '../data/db';
import { RichTextEditor } from '../components/RichTextEditor';
import { AdsModal } from '../components/AdsModal';
import { DuplicateToSellerModal } from '../components/DuplicateToSellerModal';
import { useAuth, SELLER_ACCOUNTS } from '../contexts/AuthContext';
import { activeCampaignIds, isCampaignActive, onCampaignStatusChange } from '../lib/adsStatus';
import { supabase } from '../../lib/supabase';
import { uploadImageFile, persistImage, persistImages, persistHtmlImages } from '../../lib/storage';
import { colorName } from '../../lib/colorName';
import { currencyForCountry, currencyName } from '../../lib/currency';
import { getAiConfig, setAiConfig, isAiConfigured, AI_PROVIDERS, type AiProvider } from '../lib/aiConfig';
import { generateProductWithAI, type PipelineProgress, type PipelineStage } from '../lib/ai-generator';
import { ExportButton } from '../components/ExportButton';
import type { ExportColumn } from '../lib/export';
import { allCountries, countryByCode } from '../../lib/countries';
import { flagEmoji } from '../../lib/flags';
import { CountrySelect } from '../components/CountrySelect';
import { SELLERS, DEFAULT_SELLER } from '../../lib/sellers';
import { CARRIERS, DEFAULT_CARRIER } from '../../lib/carriers';
import { FilterSelect, type FilterOption } from '../components/FilterBar';

const PRODUCT_EXPORT_COLUMNS: ExportColumn<Product>[] = [
  { header: 'Nom', value: (p) => p.name },
  { header: 'SKU', value: (p) => p.sku },
  { header: 'Pays', value: (p) => p.country ?? '' },
  { header: 'Vendeur', value: (p) => p.seller ?? DEFAULT_SELLER },
  { header: 'Prix (FCFA)', value: (p) => (p.upsells && p.upsells.length > 0 ? p.upsells[0].price : p.price) },
  { header: 'Prix barré (FCFA)', value: (p) => p.original_price },
  { header: 'Statut', value: (p) => p.status },
  { header: 'Ventes', value: (p) => p.sales ?? 0 },
  { header: 'Vues', value: (p) => p.views ?? 0 },
  { header: 'Type', value: (p) => p.type },
];

const STATUS_FILTER_OPTIONS: FilterOption[] = [
  { value: 'active', label: 'Actif' },
  { value: 'draft', label: 'Brouillon' },
];
const COUNTRY_FILTER_OPTIONS: FilterOption[] = allCountries().map((c) => ({ value: c.code, label: c.name, emoji: c.flag }));
const SELLER_FILTER_OPTIONS: FilterOption[] = SELLERS.map((s) => ({ value: s.id, label: s.label, emoji: s.emoji }));
// Workspace owner filter — drives "Tous les vendeurs" + Ismail/Simo/Younes.
const OWNER_FILTER_OPTIONS: FilterOption[] = SELLER_ACCOUNTS.map((u) => ({
  value: u.username,
  label: u.displayName,
}));

/** Small badge under the Market field: shows the official currency that the
 *  chosen market resolves to (e.g. RD Congo → Franc congolais · FC). */
function CurrencyBadge({ country, label }: { country: string; label: string }) {
  if (!country) return null;
  const cur = currencyForCountry(country);
  return (
    <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold text-[#FF9800]">
      <span className="text-xs leading-none">💱</span>
      <span>{label} : {currencyName(cur.code)} · {cur.symbol} ({cur.code})</span>
    </div>
  );
}

interface Color { name: string; hex: string; }
interface Upsell { label: string; quantity: number; price: number; unit?: string; comparePrice?: number; }

interface ProductFormData {
  name: string;
  description: string;
  price: string;
  original_price: string;
  sku: string;
  /** Internal product reference (e.g. "B17") — searchable, mirrors Drive/Sheets. */
  matricule: string;
  /** Carrier slug that fulfils this product's orders (cod_in_africa, codpay…). */
  carrier: string;
  country: string;
  seller: string;
  /** Workspace owner (ismail/simo/younes). Default = currently-logged-in user. */
  owner: string;
  status: 'active' | 'draft';
  type: 'physical' | 'digital';
  image: string;
  images: string[];
  seo_title: string;
  seo_desc: string;
  seo_slug: string;
  has_colors: boolean;
  colors: Color[];
  has_sizes: boolean;
  sizes: string[];
  /** Multi-SKU: when on, each size carries its own SKU (flows to the sheet). */
  has_size_skus: boolean;
  size_skus: Record<string, string>;
  has_upsells: boolean;
  upsells: Upsell[];
  download_url: string;
  /** Hide the storefront top nav on this product page (branded landing). */
  hide_nav: boolean;
}

type ModalMode = 'physical' | 'ai';

/** Tiny success chime via the Web Audio API (no asset, guarded). */
function playDing() {
  try {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = w.AudioContext ?? w.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.setValueAtTime(1320, ctx.currentTime + 0.1);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.36);
  } catch { /* audio blocked — silent */ }
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const emptyForm = (defaultOwner = 'ismail'): ProductFormData => ({
  name: '', description: '', price: '', original_price: '', sku: '', matricule: '', carrier: DEFAULT_CARRIER, country: '', seller: DEFAULT_SELLER,
  owner: defaultOwner,
  status: 'active', type: 'physical', image: '', images: [],
  seo_title: '', seo_desc: '', seo_slug: '',
  has_colors: false, colors: [],
  has_sizes: false, sizes: [],
  has_size_skus: false, size_skus: {},
  has_upsells: false, upsells: [],
  download_url: '',
  hide_nav: false,
});

export function ProductsPage() {
  const { t } = useLocale();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [engagement, setEngagement] = useState<Map<string, ProductEngagement>>(new Map());
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [sellerFilter, setSellerFilter] = useState('all');
  // "Tous les vendeurs" by default — clicking a name narrows to that owner.
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [featuredIds, setFeaturedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [adsProduct, setAdsProduct] = useState<Product | null>(null);
  const [activeCampaigns, setActiveCampaigns] = useState<Set<string>>(() => activeCampaignIds());

  // The list is lightweight (no description/gallery), so pull the full record
  // before opening the editor. Falls back to the list row if the fetch fails.
  async function openEditor(p: Product) {
    setLoadingEditId(p.id);
    try {
      const full = await fetchProductById(p.id);
      setEditProduct(full ?? p);
    } finally {
      setLoadingEditId(null);
    }
  }

  // Open the Ads modal with the FULL product (so its image gallery is available
  // as creative assets). Shows the list row instantly, then upgrades to the
  // full record when it arrives.
  const [adsLoadingId, setAdsLoadingId] = useState<string | null>(null);
  async function openAds(p: Product) {
    setAdsProduct(p);
    setAdsLoadingId(p.id);
    try {
      const full = await fetchProductById(p.id);
      if (full) setAdsProduct(full);
    } finally {
      setAdsLoadingId(null);
    }
  }

  // Keep the Push badges in sync with launches (same tab + across tabs).
  useEffect(() => onCampaignStatusChange(() => setActiveCampaigns(activeCampaignIds())), []);

  const [searchParams] = useSearchParams();
  useEffect(() => { const q = searchParams.get('q'); if (q != null) setQuery(q); }, [searchParams]);

  useEffect(() => {
    // The product list is now global — every user sees everything and the
    // "Vendeur" chip narrows it client-side. One fetch on mount is enough.
    fetchProducts().then((p) => { setProducts(p); setLoading(false); });
    fetchProductEngagement().then(setEngagement);
    supabase.from('store_config').select('featured_product_ids').maybeSingle()
      .then(({ data }) => setFeaturedIds(data?.featured_product_ids ?? []));
  }, []);

  const filtered = products.filter((p) => {
    if (query) {
      // Search by name, SKU, or matricule (the Drive/Sheets reference) so typing
      // a matricule like "B17" surfaces its product directly.
      const q = query.trim().toLowerCase();
      const hay = [p.name, p.sku, (p as { matricule?: string }).matricule]
        .filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (countryFilter !== 'all' && (p.country || '') !== countryFilter) return false;
    if (sellerFilter !== 'all' && (p.seller || DEFAULT_SELLER) !== sellerFilter) return false;
    if (ownerFilter !== 'all' && (p.owner || 'ismail').toLowerCase() !== ownerFilter.toLowerCase()) return false;
    return true;
  });

  const activeFilterCount =
    (statusFilter !== 'all' ? 1 : 0) + (countryFilter !== 'all' ? 1 : 0) +
    (sellerFilter !== 'all' ? 1 : 0) + (ownerFilter !== 'all' ? 1 : 0);
  function clearFilters() { setStatusFilter('all'); setCountryFilter('all'); setSellerFilter('all'); setOwnerFilter('all'); }

  function toggleSelect(id: string) {
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  async function handleBulkDelete() {
    if (!confirm(t('products.confirmBulkDelete').replace('{count}', String(selected.size)))) return;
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
    if (!confirm(t('products.confirmDelete'))) return;
    await deleteProductDB(id);
    setProducts((p) => p.filter((x) => x.id !== id));
  }

  // Smart duplicate: open the seller-picker modal. Confirming clones the full
  // product (gallery, description, variants…) into the chosen seller's
  // workspace. When duplicating to YOURSELF, it appears immediately in the
  // current list; when to another seller, it moves out of view (correctly).
  const [duplicateTarget, setDuplicateTarget] = useState<Product | null>(null);

  async function handleDuplicate(p: Product) {
    setDuplicateTarget(p);
  }

  async function confirmDuplicate(ownerUsername: string) {
    const p = duplicateTarget;
    if (!p) return;
    setDuplicatingId(p.id);
    try {
      const full = (await fetchProductById(p.id)) ?? p;
      const stamp = Date.now();
      const baseSlug = full.seo_slug || full.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const copy: Product = {
        ...full,
        id: `prod_${stamp}`,
        // Keep the title clean (no "(copie)"); only the slug stays unique.
        name: full.name,
        seo_slug: `${baseSlug}-copie-${stamp.toString(36)}`,
        status: 'draft',
        sales: 0,
        views: 0,
      };
      await insertProductDB(copy, ownerUsername);
      // Only show on the current page if we duplicated into the active workspace.
      if (ownerUsername === (user?.username ?? '').toLowerCase()) {
        setProducts((prev) => [copy, ...prev]);
      }
    } finally {
      setDuplicatingId(null);
      setDuplicateTarget(null);
    }
  }

  return (
    <div className="space-y-5">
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
              {filtered.length} {t('products.count')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition"
            >
              <Trash2 className="w-3.5 h-3.5" /> {t('products.delete')} ({selected.size})
            </button>
          )}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('products.search')}
              className="h-9 pl-8 pr-3 w-44 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 transition"
            />
          </div>
          <ExportButton rows={filtered} columns={PRODUCT_EXPORT_COLUMNS} filename="produits" title="Produits" />
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] active:scale-95 transition"
          >
            <Plus className="w-4 h-4" /> {t('products.add')}
          </button>
        </div>
      </div>

      {/* Detailed filters */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--admin-muted)] mr-1">
          <Filter className="w-3.5 h-3.5" /> Filtres
        </span>
        <FilterSelect
          icon={<Check className="w-3.5 h-3.5 text-[var(--admin-muted)]" />}
          value={statusFilter} onChange={setStatusFilter} options={STATUS_FILTER_OPTIONS}
          allLabel="Tous les statuts" width="w-44"
        />
        <FilterSelect
          icon={<span className="text-sm leading-none">🌍</span>}
          value={countryFilter} onChange={setCountryFilter} options={COUNTRY_FILTER_OPTIONS}
          allLabel="Tous les pays" searchable
        />
        <FilterSelect
          icon={<span className="text-sm leading-none">🧾</span>}
          value={sellerFilter} onChange={setSellerFilter} options={SELLER_FILTER_OPTIONS}
          allLabel="Tous les comptes" width="w-48"
        />
        <FilterSelect
          icon={<span className="text-sm leading-none">👤</span>}
          value={ownerFilter} onChange={setOwnerFilter} options={OWNER_FILTER_OPTIONS}
          allLabel="Tous les vendeurs" width="w-44"
        />
        {activeFilterCount > 0 && (
          <button
            onClick={clearFilters}
            className="inline-flex items-center gap-1 px-2.5 h-9 rounded-xl text-xs font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition"
          >
            <X className="w-3.5 h-3.5" /> Effacer ({activeFilterCount})
          </button>
        )}
      </div>

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3 text-[var(--admin-muted)]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm font-medium">{t('common.loading')}</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-[var(--admin-muted)]">
            <Package className="w-10 h-10 opacity-30" />
            <p className="text-sm font-medium">{t('products.empty')}</p>
            <button onClick={() => setCreateOpen(true)} className="text-xs font-bold text-[#FF9800] hover:underline">
              {t('products.createFirst')}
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
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">{t('products.col.product')}</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] hidden sm:table-cell">{t('orders.col.market')}</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] hidden sm:table-cell">{t('products.col.views')}</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] hidden sm:table-cell">{t('products.col.sales')}</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">{t('products.col.price')}</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] hidden md:table-cell">{t('products.col.status')}</th>
                  <th className="p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">Ads</th>
                  <th className="p-3 text-right text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">{t('products.col.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filtered.map((p) => {
                  const isFeatured = featuredIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => openEditor(p)}
                      title={t('products.edit')}
                      className="hover:bg-[var(--admin-hover)] transition-colors cursor-pointer"
                    >
                      <td className="p-3" onClick={(e) => e.stopPropagation()}>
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
                        {p.country ? (
                          <span
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--admin-text)] whitespace-nowrap"
                            title={countryByCode(p.country)?.name ?? p.country}
                          >
                            <span className="text-base leading-none">{flagEmoji(p.country)}</span>
                            {p.country.toUpperCase()}
                          </span>
                        ) : (
                          <span className="text-xs text-[var(--admin-muted)]">—</span>
                        )}
                      </td>
                      <td className="p-3 hidden sm:table-cell">
                        <span className="text-xs font-medium text-[var(--admin-text-soft)]">
                          {(engagement.get(p.id)?.uniqueViews ?? p.views ?? 0).toLocaleString('fr-FR')}
                        </span>
                      </td>
                      <td className="p-3 hidden sm:table-cell">
                        <span className="text-xs font-medium text-[var(--admin-text-soft)]">
                          {(engagement.get(p.id)?.sales ?? p.sales ?? 0).toLocaleString('fr-FR')}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="text-sm font-bold text-[var(--admin-text)] whitespace-nowrap">
                          {Number(
                            (p as any).upsells?.length > 0
                              ? (p as any).upsells[0].price
                              : p.price,
                          ).toLocaleString('fr-FR')} {currencyForCountry(p.country).symbol}
                        </span>
                      </td>
                      <td className="p-3 hidden md:table-cell">
                        <span className={[
                          'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider',
                          p.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-[var(--admin-hover)] text-[var(--admin-muted)]',
                        ].join(' ')}>
                          {p.status === 'active' ? t('products.status.active') : t('products.status.draft')}
                        </span>
                      </td>
                      <td className="p-3" onClick={(e) => e.stopPropagation()}>
                        {(() => {
                          const live = activeCampaigns.has(p.id);
                          return (
                            <button
                              onClick={() => openAds(p)}
                              disabled={adsLoadingId === p.id}
                              title={live ? 'Campagne active — gérer les Ads' : 'Lancer / gérer les Ads'}
                              className={[
                                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap disabled:opacity-60',
                                live
                                  ? 'bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25'
                                  : 'bg-[#FF9800]/10 text-[#FF9800] hover:bg-[#FF9800]/20',
                              ].join(' ')}
                            >
                              <span className={[
                                'w-1.5 h-1.5 rounded-full',
                                live ? 'bg-emerald-500 animate-pulse' : 'bg-[var(--admin-muted)]',
                              ].join(' ')} />
                              {adsLoadingId === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Megaphone className="w-3.5 h-3.5" />}
                              {live ? 'Active' : 'Push'}
                            </button>
                          );
                        })()}
                      </td>
                      <td className="p-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => toggleFeatured(p.id)}
                            title={t('products.toggleFeatured')}
                            className={['p-1.5 rounded-lg transition-all', isFeatured ? 'text-amber-400' : 'text-[var(--admin-muted)] hover:text-amber-400'].join(' ')}
                          >
                            <Star className={['w-3.5 h-3.5', isFeatured ? 'fill-current' : ''].join(' ')} />
                          </button>
                          <a
                            href={`/products/${(p as any).seo_slug || p.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={t('products.viewOnStore')}
                            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </a>
                          <button
                            onClick={() => openEditor(p)}
                            disabled={loadingEditId === p.id}
                            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-all disabled:opacity-60"
                            title={t('products.edit')}
                          >
                            {loadingEditId === p.id
                              ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              : <Edit2 className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => handleDuplicate(p)}
                            disabled={duplicatingId === p.id}
                            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-[#FF9800] transition-all disabled:opacity-60"
                            title={t('products.duplicate')}
                          >
                            {duplicatingId === p.id
                              ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-red-500 transition-all"
                            title={t('products.delete')}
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
            title={t('products.modal.newTitle')}
            defaultOwner={(user?.username ?? 'ismail').toLowerCase()}
            onClose={() => setCreateOpen(false)}
            onSave={(p) => { setProducts((prev) => [p, ...prev]); setCreateOpen(false); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editProduct && (
          <ProductModal
            title={t('products.modal.editTitle')}
            initial={editProduct}
            onClose={() => setEditProduct(null)}
            onSave={(p) => { setProducts((prev) => prev.map((x) => x.id === p.id ? p : x)); setEditProduct(null); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {duplicateTarget && (
          <DuplicateToSellerModal
            productName={duplicateTarget.name}
            defaultOwner={(user?.username ?? 'ismail').toLowerCase()}
            busy={!!duplicatingId}
            onClose={() => setDuplicateTarget(null)}
            onConfirm={confirmDuplicate}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {adsProduct && (
          <AdsModal
            product={{
              id: adsProduct.id,
              name: adsProduct.name,
              sku: adsProduct.sku,
              country: adsProduct.country,
              seo_slug: adsProduct.seo_slug,
              image: adsProduct.image,
              images: adsProduct.images,
            }}
            onLaunched={(id) => setActiveCampaigns((prev) => new Set(prev).add(id))}
            onClose={() => setAdsProduct(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ProductModal({
  title, initial, defaultOwner, onClose, onSave,
}: {
  title: string;
  initial?: Product;
  /** Username pre-selected in the Owner dropdown for new products. */
  defaultOwner?: string;
  onClose: () => void;
  onSave: (p: Product) => void;
}) {
  const { t } = useLocale();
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
        matricule: i.matricule ?? '',
        carrier: i.carrier || DEFAULT_CARRIER,
        country: i.country ?? '',
        seller: i.seller ?? DEFAULT_SELLER,
        owner: (i.owner ?? 'ismail').toLowerCase(),
        status: i.status ?? 'active',
        type: i.type ?? 'physical',
        image: i.image ?? '',
        images: (() => {
          const imgs = Array.isArray(i.images) ? i.images.filter(Boolean) : [];
          return imgs.length > 0 ? imgs : (i.image ? [i.image] : []);
        })(),
        seo_title: i.seo_title ?? '',
        seo_desc: i.seo_desc ?? '',
        seo_slug: i.seo_slug ?? '',
        has_colors: !!(i.colors?.length),
        colors: i.colors ?? [],
        has_sizes: !!(i.sizes?.length),
        sizes: i.sizes ?? [],
        has_size_skus: !!(i.size_skus && Object.keys(i.size_skus).length),
        size_skus: (i.size_skus && typeof i.size_skus === 'object') ? i.size_skus : {},
        has_upsells: !!(i.upsells?.length),
        upsells: i.upsells ?? [],
        download_url: i.download_url ?? '',
        hide_nav: !!i.hide_nav,
      };
    }
    return emptyForm(defaultOwner ?? 'ismail');
  });
  const [tab, setTab] = useState<'info' | 'variants' | 'seo' | 'settings'>('info');
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [imageError, setImageError] = useState<string | null>(null);
  const [aiUrl, setAiUrl] = useState('');
  const [aiImage, setAiImage] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiProgress, setAiProgress] = useState<PipelineProgress | null>(null);
  const [showAiSettings, setShowAiSettings] = useState(false);
  const imageFileRef = useRef<HTMLInputElement>(null);
  const aiImageFileRef = useRef<HTMLInputElement>(null);

  function set<K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // Opening a hidden <input type=file> via .click() is prone to firing twice
  // from a single gesture (Chromium replays the queued click when focus returns
  // from the OS picker, especially on mobile) — which reopens the dialog a beat
  // later and forces a second pick. A short re-entrancy guard collapses any
  // duplicate trigger from the same gesture into one real open.
  const pickerLastOpenRef = useRef(0);
  function openPicker(ref: React.RefObject<HTMLInputElement | null>) {
    const now = Date.now();
    if (now - pickerLastOpenRef.current < 800) return;
    pickerLastOpenRef.current = now;
    ref.current?.click();
  }

  async function handleAiGenerate() {
    setAiGenerating(true);
    setAiProgress({ stage: 'analyzing', message: 'Démarrage du pipeline visuel…', percent: 0 });
    try {
      const marketName = countryByCode(form.country)?.name ?? '';
      const result = await generateProductWithAI(aiImage, aiUrl, (p) => setAiProgress(p), { marketName });
      setForm((f) => ({
        ...f,
        name: result.name,
        description: result.description,
        price: String(result.price),
        original_price: String(result.original_price),
        sku: result.sku,
        seo_title: result.seo_title,
        seo_desc: result.seo_desc,
        seo_slug: result.seo_slug,
        image: result.image || f.image,
        images: result.images && result.images.length > 0 ? result.images : f.images,
        has_upsells: result.has_upsells,
        upsells: result.upsells,
      }));
      // Brief reveal of the success state + a "done" chime, then jump to the
      // physical tab so the user sees the auto-filled funnel (no auto-save).
      playDing();
      await new Promise((r) => setTimeout(r, 600));
      setMode('physical');
      setTab('info');
    } finally {
      setAiGenerating(false);
      setAiProgress(null);
    }
  }

  async function handleImagesUpload(files: FileList | File[]) {
    const MAX_IMAGES = 5;
    const fileArr = Array.from(files).slice(0, MAX_IMAGES - form.images.length);
    if (fileArr.length === 0) return;
    setImageError(null);
    setImageUploading(true);
    setUploadingCount(fileArr.length);
    try {
      // Each upload is auto-converted to lightweight WebP in storage.ts, then
      // only the public URL is kept on the row (no base64 → no egress leak).
      const urls = await Promise.all(fileArr.map((f) => uploadImageFile(f)));
      setForm((f) => {
        const newImages = [...f.images, ...urls].slice(0, MAX_IMAGES);
        return { ...f, images: newImages, image: newImages[0] ?? f.image };
      });
    } catch (err) {
      console.error('[products] image upload failed', err);
      setImageError("Échec de l'envoi de l'image. Vérifiez votre connexion et réessayez.");
    } finally {
      setImageUploading(false);
      setUploadingCount(0);
    }
  }

  async function handleAiImageUpload(file: File) {
    setAiImage(await readFileAsBase64(file));
  }

  async function handleSave() {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      // Safety net: anything still carrying base64 at save time — AI-generated
      // images (returned as data URLs) or images pasted inline into the rich
      // description — gets lifted into Storage now, so the row we write holds
      // only lightweight URLs.
      const images = await persistImages(form.images);
      const image = images[0] ?? (await persistImage(form.image));
      const description = await persistHtmlImages(form.description);
      const id = initial?.id ?? `prod_${Date.now()}`;
      const payload = {
        id,
        name: form.name,
        image,
        images,
        price: Number(form.price) || 0,
        original_price: Number(form.original_price) || 0,
        status: form.status,
        type: form.type,
        sku: form.sku,
        matricule: form.matricule.trim(),
        carrier: form.carrier,
        country: form.country,
        seller: form.seller,
        owner: form.owner,
        description,
        seo_title: form.seo_title,
        seo_desc: form.seo_desc,
        seo_slug: form.seo_slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        colors: form.has_colors ? form.colors : [],
        sizes: form.has_sizes ? form.sizes : [],
        // Only persist per-size SKUs for sizes that still exist, and only when
        // both Sizes + Multi-SKU are enabled.
        size_skus: (form.has_sizes && form.has_size_skus)
          ? Object.fromEntries(form.sizes.filter((s) => form.size_skus[s]?.trim()).map((s) => [s, form.size_skus[s].trim()]))
          : {},
        upsells: form.has_upsells ? form.upsells : [],
        hide_nav: form.hide_nav,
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
      style={{ background: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(6px)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      // Intentionally NO close-on-backdrop-click: an accidental click outside the
      // editor must never discard an in-progress product. Close only via the ✕ or Save.
    >
      <motion.div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col"
        style={{
          boxShadow: '0 25px 70px -15px rgba(0, 0, 0, 0.55), 0 10px 30px -10px rgba(0, 0, 0, 0.35)',
        }}
        initial={{ opacity: 0, scale: 0.93, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 24 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)] shrink-0 bg-[var(--admin-surface)]">
          <h3 className="text-base font-extrabold text-[var(--admin-text)]">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!initial && !showAiSettings && (
          <div className="px-5 pt-4 shrink-0 bg-[var(--admin-surface)]">
            <div className="flex items-stretch gap-3">
              {([
                { key: 'physical' as const, icon: <Package className="w-6 h-6" />, title: t('products.modal.tabPhysical'), sub: t('products.modal.tabPhysicalSub') },
                { key: 'ai' as const, icon: <Sparkles className="w-6 h-6" />, title: t('products.modal.tabAi'), sub: t('products.modal.tabAiSub') },
              ]).map(({ key, icon, title, sub }) => (
                <button
                  key={key}
                  onClick={() => setMode(key)}
                  className={[
                    'flex-1 flex flex-col items-center justify-center gap-2 py-5 rounded-2xl border-2 transition text-center',
                    mode === key
                      ? 'bg-[#FF9800]/10 border-[#FF9800] text-[var(--admin-text)] shadow-md shadow-[#FF9800]/15'
                      : 'border-[var(--admin-border)] text-[var(--admin-text-soft)] hover:border-[#FF9800]/40 hover:bg-[var(--admin-hover)]',
                  ].join(' ')}
                >
                  <span className={mode === key ? 'text-[#FF9800]' : 'text-[var(--admin-muted)]'}>{icon}</span>
                  <span className="text-sm font-extrabold">{title}</span>
                  <span className="text-[10px] font-medium text-[var(--admin-muted)]">{sub}</span>
                </button>
              ))}
              {/* AI provider/API-key settings */}
              <button
                onClick={() => setShowAiSettings(true)}
                title="Paramètres IA (clé API, modèle)"
                className="shrink-0 w-12 self-stretch flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-[var(--admin-border)] text-[var(--admin-muted)] hover:border-[#FF9800]/40 hover:text-[#FF9800] hover:bg-[var(--admin-hover)] transition relative"
              >
                <Settings className="w-5 h-5" />
                <span className={['w-1.5 h-1.5 rounded-full', isAiConfigured() ? 'bg-emerald-500' : 'bg-[var(--admin-muted)]'].join(' ')} />
              </button>
            </div>
          </div>
        )}

        {!initial && showAiSettings && (
          <AiSettingsPanel onBack={() => setShowAiSettings(false)} />
        )}

        {showAiSettings ? null : mode === 'ai' ? (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[var(--admin-surface)]">
            <div className="rounded-xl bg-gradient-to-br from-violet-500/10 to-[#FF9800]/10 border border-violet-500/20 p-4">
              <p className="text-sm font-extrabold text-[var(--admin-text)] mb-1">{t('products.ai.title')}</p>
              <p className="text-xs text-[var(--admin-muted)]">
                {t('products.ai.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t('products.modal.market')}>
                <CountrySelect
                  value={form.country}
                  onChange={(code) => set('country', code)}
                  placeholder={t('products.modal.selectCountry')}
                  searchPlaceholder={t('markets.search')}
                />
                <CurrencyBadge country={form.country} label={t('products.modal.currency')} />
                <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                  {t('products.modal.marketHintAi')}
                </p>
              </Field>
              <Field label={t('products.modal.owner')}>
                <select
                  value={form.owner}
                  onChange={(e) => set('owner', e.target.value)}
                  className="admin-input"
                >
                  {SELLER_ACCOUNTS.map((u) => (
                    <option key={u.username} value={u.username}>{u.displayName}</option>
                  ))}
                </select>
                <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                  {t('products.modal.ownerHint')}
                </p>
              </Field>
            </div>

            <Field label={t('products.modal.account')}>
              <select
                value={form.seller}
                onChange={(e) => set('seller', e.target.value)}
                className="admin-input"
              >
                {SELLERS.map((s) => (
                  <option key={s.id} value={s.id}>{s.emoji} {s.label}</option>
                ))}
              </select>
            </Field>

            <Field label={t('products.ai.image')}>
              <div
                onClick={() => openPicker(aiImageFileRef)}
                className="border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 rounded-xl p-6 cursor-pointer transition-colors text-center bg-[var(--admin-input)]"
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
                    <p className="text-xs text-[var(--admin-muted)] font-medium">{t('products.modal.imageUpload')}</p>
                    <p className="text-[10px] text-[var(--admin-muted)] mt-0.5">{t('products.modal.imageFormats')}</p>
                  </>
                )}
              </div>
              <input ref={aiImageFileRef} type="file" accept="image/*" className="hidden"
                onClick={(e) => { (e.target as HTMLInputElement).value = ''; }}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleAiImageUpload(f); }} />
            </Field>

            <Field label={t('products.ai.url')}>
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
                <input type="url" value={aiUrl} onChange={(e) => setAiUrl(e.target.value)}
                  placeholder="https://..." className="admin-input pl-9" />
              </div>
            </Field>

            {!aiImage && !aiUrl && (
              <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-500/10 rounded-xl p-3">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {t('products.ai.warn')}
              </div>
            )}

            <button
              onClick={handleAiGenerate}
              disabled={aiGenerating || (!aiImage && !aiUrl)}
              className="w-full py-3 rounded-xl text-sm font-extrabold bg-gradient-to-br from-violet-500 to-[#FF9800] text-white shadow-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition"
            >
              {aiGenerating
                ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('products.ai.generating')}</>
                : <><Sparkles className="w-4 h-4" /> {t('products.ai.generate')}</>
              }
            </button>
            <p className="text-[11px] text-[var(--admin-muted)] text-center font-medium leading-snug">
              {t('products.ai.pipeline')}
            </p>
          </div>
        ) : (
          <>
            <div className="flex gap-0 px-5 pt-3 border-b border-[var(--admin-border)] shrink-0 bg-[var(--admin-surface)]">
              {([
                { key: 'info' as const, label: t('products.modal.tabInfo') },
                { key: 'variants' as const, label: t('products.modal.tabVariants') },
                { key: 'seo' as const, label: t('products.modal.tabSeo') },
                { key: 'settings' as const, label: t('products.modal.tabSettings') },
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

            <div className="flex-1 overflow-y-auto px-5 py-4 bg-[var(--admin-surface)]">
              {tab === 'info' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label={t('products.modal.market')}>
                      <CountrySelect
                        value={form.country}
                        onChange={(code) => set('country', code)}
                        placeholder={t('products.modal.selectCountry')}
                        searchPlaceholder={t('markets.search')}
                      />
                      <CurrencyBadge country={form.country} label={t('products.modal.currency')} />
                      <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                        {t('products.modal.marketHint')}
                      </p>
                    </Field>
                    <Field label={t('products.modal.owner')}>
                      <select
                        value={form.owner}
                        onChange={(e) => set('owner', e.target.value)}
                        className="admin-input"
                      >
                        {SELLER_ACCOUNTS.map((u) => (
                          <option key={u.username} value={u.username}>{u.displayName}</option>
                        ))}
                      </select>
                      <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                        {t('products.modal.ownerHint')}
                      </p>
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label={t('products.modal.account')}>
                      <select
                        value={form.seller}
                        onChange={(e) => set('seller', e.target.value)}
                        className="admin-input"
                      >
                        {SELLERS.map((s) => (
                          <option key={s.id} value={s.id}>{s.emoji} {s.label}</option>
                        ))}
                      </select>
                      <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                        {t('products.modal.accountHint')}
                      </p>
                    </Field>
                    <Field label={t('products.modal.matricule')}>
                      <input
                        type="text"
                        value={form.matricule}
                        onChange={(e) => set('matricule', e.target.value)}
                        placeholder={t('products.modal.matriculePh')}
                        className="admin-input font-mono uppercase"
                      />
                      <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                        {t('products.modal.matriculeHint')}
                      </p>
                    </Field>
                  </div>

                  <Field label={t('products.modal.carrier')}>
                    <select
                      value={form.carrier || DEFAULT_CARRIER}
                      onChange={(e) => set('carrier', e.target.value)}
                      className="admin-input"
                    >
                      {CARRIERS.map((c) => (
                        <option key={c.slug} value={c.slug}>{c.icon} {c.name}</option>
                      ))}
                    </select>
                    <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                      {t('products.modal.carrierHint')}
                    </p>
                  </Field>

                  <Field label={`${t('products.modal.photos')}${form.images.length > 0 ? ` (${form.images.length}/5)` : ''}`}>
                    {(form.images.length > 0 || imageUploading) ? (
                      <div className="grid grid-cols-3 gap-2 mb-1">
                        {form.images.map((src, i) => (
                          <div key={`img-${i}-${src.slice(0, 16)}`} className={[
                            'relative group aspect-square rounded-xl overflow-hidden bg-[var(--admin-input)] border-2',
                            i === 0 ? 'border-[#FF9800]' : 'border-[var(--admin-border)]',
                          ].join(' ')}>
                            <img src={src} alt={`photo ${i + 1}`} className="w-full h-full object-cover" />
                            {/* Remove — ONLY this X removes the image (always visible, never on click of the image). */}
                            <button
                              type="button"
                              onClick={() => setForm((f) => {
                                const imgs = f.images.filter((_, j) => j !== i);
                                return { ...f, images: imgs, image: imgs[0] ?? '' };
                              })}
                              aria-label="Retirer cette photo"
                              title="Retirer cette photo"
                              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/65 hover:bg-red-500 text-white flex items-center justify-center transition shadow"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            {/* Reorder ‹ › */}
                            <div className="absolute top-1 left-1 flex gap-0.5">
                              <button
                                type="button" disabled={i === 0}
                                onClick={() => setForm((f) => { const n = [...f.images]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return { ...f, images: n, image: n[0] ?? '' }; })}
                                aria-label="Déplacer à gauche" title="Déplacer à gauche"
                                className="w-5 h-5 rounded bg-black/55 hover:bg-black/80 text-white flex items-center justify-center disabled:opacity-0 transition"
                              >
                                <ChevronLeft className="w-3 h-3" />
                              </button>
                              <button
                                type="button" disabled={i === form.images.length - 1}
                                onClick={() => setForm((f) => { const n = [...f.images]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return { ...f, images: n, image: n[0] ?? '' }; })}
                                aria-label="Déplacer à droite" title="Déplacer à droite"
                                className="w-5 h-5 rounded bg-black/55 hover:bg-black/80 text-white flex items-center justify-center disabled:opacity-0 transition"
                              >
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            </div>
                            {/* Principal badge / set-principal */}
                            {i === 0 ? (
                              <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#FF9800] text-white">
                                <Star className="w-2.5 h-2.5 fill-current" /> Principale
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setForm((f) => { const n = [...f.images]; const [m] = n.splice(i, 1); n.unshift(m); return { ...f, images: n, image: n[0] ?? '' }; })}
                                title="Définir comme image principale"
                                className="absolute bottom-1 left-1 inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/65 hover:bg-[#FF9800] text-white transition"
                              >
                                <Star className="w-2.5 h-2.5" /> Principale
                              </button>
                            )}
                          </div>
                        ))}
                        {/* Pending tiles — image is being converted to WebP + uploaded */}
                        {imageUploading && Array.from({ length: Math.max(1, uploadingCount) }).map((_, i) => (
                          <div key={`pending-${i}`} className="aspect-square rounded-xl border-2 border-[#FF9800]/40 bg-[#FF9800]/5 flex flex-col items-center justify-center gap-1.5">
                            <Loader2 className="w-5 h-5 text-[#FF9800] animate-spin" />
                            <span className="text-[9px] text-[#FF9800] font-bold uppercase tracking-wider">WebP…</span>
                          </div>
                        ))}
                        {!imageUploading && form.images.length < 5 && (
                          <div
                            onClick={() => openPicker(imageFileRef)}
                            className="aspect-square rounded-xl border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 cursor-pointer transition-colors bg-[var(--admin-input)] flex flex-col items-center justify-center gap-1"
                          >
                            <Upload className="w-5 h-5 text-[var(--admin-muted)]" />
                            <span className="text-[10px] text-[var(--admin-muted)] font-medium">Ajouter</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        onClick={() => openPicker(imageFileRef)}
                        className="border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 rounded-xl p-6 cursor-pointer transition-colors bg-[var(--admin-input)] text-center"
                      >
                        <Upload className="w-8 h-8 mx-auto text-[var(--admin-muted)] mb-2" />
                        <p className="text-xs font-bold text-[var(--admin-text)]">{t('products.modal.imageUpload')}</p>
                        <p className="text-[10px] text-[var(--admin-muted)] mt-0.5">{t('products.modal.imageFormats')} · jusqu'à 5 photos</p>
                      </div>
                    )}
                    <input ref={imageFileRef} type="file" accept="image/*" multiple className="hidden"
                      onClick={(e) => { (e.target as HTMLInputElement).value = ''; }}
                      onChange={(e) => { const files = e.target.files ? Array.from(e.target.files) : []; if (files.length) void handleImagesUpload(files); }} />
                    {imageUploading && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FF9800]">
                        <Loader2 className="w-3 h-3 animate-spin" /> Conversion en WebP & envoi…
                      </p>
                    )}
                    {imageError && (
                      <p className="mt-1.5 text-[11px] font-bold text-red-500">{imageError}</p>
                    )}
                  </Field>

                  <Field label={t('products.modal.name')}>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        if (!initial) {
                          setForm((f) => ({
                            ...f,
                            name,
                            seo_slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
                          }));
                        } else {
                          set('name', name);
                        }
                      }}
                      placeholder={t('products.modal.namePh')}
                      className="admin-input"
                    />
                  </Field>

                  <Field label={t('products.modal.descRich')}>
                    <RichTextEditor
                      value={form.description}
                      onChange={(v) => set('description', v)}
                      placeholder={t('products.modal.descPh')}
                    />
                  </Field>

                  {!form.has_upsells && (() => {
                    const cur = currencyForCountry(form.country);
                    return (
                      <div className="grid grid-cols-2 gap-3">
                        <Field label={`${t('products.price')} (${cur.symbol})`}>
                          <div className="relative">
                            <input type="number" value={form.price} onChange={(e) => set('price', e.target.value)}
                              placeholder="24900" className="admin-input pr-14" />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-[var(--admin-muted)] uppercase tracking-wider pointer-events-none">{cur.symbol}</span>
                          </div>
                        </Field>
                        <Field label={`${t('products.originalPrice')} (${cur.symbol})`}>
                          <div className="relative">
                            <input type="number" value={form.original_price} onChange={(e) => set('original_price', e.target.value)}
                              placeholder="35000" className="admin-input pr-14" />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-[var(--admin-muted)] uppercase tracking-wider pointer-events-none">{cur.symbol}</span>
                          </div>
                        </Field>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-2 gap-3">
                    <Field label={t('products.sku')}>
                      <input type="text" value={form.sku} onChange={(e) => set('sku', e.target.value)}
                        placeholder={t('products.modal.skuPh')} className="admin-input" />
                    </Field>
                    <Field label={t('products.col.status')}>
                      <select value={form.status} onChange={(e) => set('status', e.target.value as 'active' | 'draft')} className="admin-input">
                        <option value="active">{t('products.modal.statusActive')}</option>
                        <option value="draft">{t('products.modal.statusDraft')}</option>
                      </select>
                    </Field>
                  </div>

                  {form.type === 'digital' && (
                    <Field label={t('products.modal.downloadUrl')}>
                      <input type="url" value={form.download_url} onChange={(e) => set('download_url', e.target.value)}
                        placeholder={t('products.modal.downloadUrlPh')} className="admin-input" />
                    </Field>
                  )}
                </div>
              )}

              {tab === 'variants' && (
                <div className="space-y-4">
                  <VariantSection label={t('products.variants.colors')} emoji="🎨" enabled={form.has_colors} onToggle={(v) => set('has_colors', v)}>
                    <div className="space-y-2">
                      {form.colors.map((c, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input
                            type="color"
                            value={c.hex}
                            onChange={(e) => {
                              const hex = e.target.value;
                              const n = [...form.colors];
                              const cur = n[i];
                              // Auto-name from the hex while the merchant hasn't set a
                              // custom name (empty, or still the previous auto value),
                              // so colors are never saved nameless.
                              const name = !cur.name?.trim() || cur.name === colorName(cur.hex)
                                ? colorName(hex)
                                : cur.name;
                              n[i] = { ...cur, hex, name };
                              set('colors', n);
                            }}
                            className="w-8 h-8 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                          />
                          <input
                            type="text"
                            value={c.name}
                            onChange={(e) => { const n = [...form.colors]; n[i] = { ...n[i], name: e.target.value }; set('colors', n); }}
                            placeholder={colorName(c.hex)} className="admin-input flex-1 text-xs"
                          />
                          <button onClick={() => set('colors', form.colors.filter((_, j) => j !== i))}
                            className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg transition">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <button onClick={() => set('colors', [...form.colors, { name: '', hex: '#FF9800' }])}
                        className="text-xs font-bold text-[#FF9800] hover:underline">{t('products.variants.colorAdd')}</button>
                    </div>
                  </VariantSection>

                  <VariantSection label={t('products.variants.sizes')} emoji="📐" enabled={form.has_sizes} onToggle={(v) => set('has_sizes', v)}>
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {form.sizes.map((s, i) => (
                          <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--admin-input)] border border-[var(--admin-border)] rounded-lg text-xs font-bold text-[var(--admin-text)]">
                            {s}
                            <button onClick={() => set('sizes', form.sizes.filter((_, j) => j !== i))} className="text-[var(--admin-muted)] hover:text-red-500 ml-0.5">
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <SizeInput onAdd={(s) => set('sizes', [...form.sizes, s])} placeholder={t('products.variants.sizePh')} />

                      {/* Multi-SKU: a SKU per size. Activating it reveals one SKU
                          input per size; that SKU flows to the order → Google Sheet
                          when a shopper buys that size. */}
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] px-3 py-2.5">
                        <div className="min-w-0">
                          <span className="block text-xs font-extrabold text-[var(--admin-text)]">{t('products.variants.multiSku')}</span>
                          <span className="block text-[10px] text-[var(--admin-muted)] mt-0.5">
                            {t('products.variants.multiSkuHint')}
                          </span>
                        </div>
                        <ToggleSwitch enabled={form.has_size_skus} onToggle={(v) => set('has_size_skus', v)} />
                      </div>

                      {form.has_size_skus && (
                        form.sizes.length === 0 ? (
                          <p className="text-[11px] text-amber-600 font-medium">{t('products.variants.multiSkuAddFirst')}</p>
                        ) : (
                          <div className="space-y-1.5">
                            {form.sizes.map((s) => (
                              <div key={`sku-${s}`} className="flex items-center gap-2">
                                <span className="shrink-0 w-12 text-center px-2 py-1.5 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs font-extrabold text-[var(--admin-text)]">
                                  {s}
                                </span>
                                <input
                                  type="text"
                                  value={form.size_skus[s] ?? ''}
                                  onChange={(e) => set('size_skus', { ...form.size_skus, [s]: e.target.value })}
                                  placeholder={t('products.variants.sizeSkuPh').replace('{size}', s)}
                                  className="admin-input flex-1 text-xs font-mono"
                                />
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  </VariantSection>

                  <VariantSection label={t('products.variants.upsells')} emoji="🚀" enabled={form.has_upsells} onToggle={(v) => set('has_upsells', v)}>
                    <div className="space-y-3">
                      {form.upsells.map((u, i) => {
                        const sym = currencyForCountry(form.country).symbol;
                        const fmt = (n: number) => Number(n || 0).toLocaleString('fr-FR');
                        const basePrice = Number(form.price) || 0;
                        const unitOriginal = Number(form.original_price) || Math.round(basePrice * 1.4);
                        const autoCompare = (u.quantity || 1) * unitOriginal;
                        const compare = u.comparePrice && u.comparePrice > u.price ? u.comparePrice : autoCompare;
                        const savings = Math.max(0, compare - (u.price || 0));
                        const unitLabel = (u.unit && u.unit.trim()) || t('products.variants.upsellUnit');
                        const upd = (patch: Partial<Upsell>) => { const n = [...form.upsells]; n[i] = { ...n[i], ...patch }; set('upsells', n); };
                        return (
                          <div key={i} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-input)]/40 p-3 space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#FF9800]/15 text-[#FF9800] text-xs font-extrabold shrink-0">{i + 1}</span>
                              <FieldMini label={t('products.variants.upsellTitle')} className="flex-1">
                                <input
                                  type="text" value={u.label}
                                  onChange={(e) => upd({ label: e.target.value })}
                                  placeholder={t('products.variants.upsellPh')} className="admin-input w-full text-xs"
                                />
                              </FieldMini>
                              <button onClick={() => set('upsells', form.upsells.filter((_, j) => j !== i))}
                                className="p-1.5 mt-4 text-red-500 hover:bg-red-500/10 rounded-lg transition shrink-0" title={t('products.modal.cancel')}>
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <FieldMini label={t('products.variants.upsellUnitLabel')}>
                                <input
                                  type="text" value={u.unit ?? ''}
                                  onChange={(e) => upd({ unit: e.target.value })}
                                  placeholder={t('products.variants.upsellUnit')} className="admin-input w-full text-xs"
                                  title={t('products.variants.upsellUnitHint')}
                                />
                              </FieldMini>
                              <FieldMini label={t('products.variants.upsellQtyLabel')}>
                                <input
                                  type="number" min={1} value={u.quantity}
                                  onChange={(e) => upd({ quantity: Number(e.target.value) })}
                                  placeholder={t('products.variants.upsellQty')} className="admin-input w-full text-xs"
                                />
                              </FieldMini>
                              <FieldMini label={`${t('products.variants.upsellFinalLabel')} (${sym})`}>
                                <input
                                  type="number" min={0} value={u.price}
                                  onChange={(e) => upd({ price: Number(e.target.value) })}
                                  placeholder={sym} className="admin-input w-full text-xs font-bold"
                                />
                              </FieldMini>
                              <FieldMini label={`${t('products.variants.upsellCompareLabel')} (${sym})`}>
                                <input
                                  type="number" min={0} value={u.comparePrice ?? ''}
                                  onChange={(e) => upd({ comparePrice: e.target.value === '' ? undefined : Number(e.target.value) })}
                                  placeholder={fmt(autoCompare)} className="admin-input w-full text-xs"
                                />
                              </FieldMini>
                            </div>
                            {/* Live customer preview — mirrors the storefront offer card */}
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--admin-muted)] mb-1">{t('products.variants.upsellPreview')}</p>
                              {u.label || u.price ? (
                                <div className="relative rounded-[14px] p-2.5 flex items-center gap-2.5 bg-[#FF9800]/10 border-2 border-[#3E2723] shadow-sm">
                                  {i === 1 && (
                                    <span className="absolute -top-2.5 right-3 bg-[#FF9800] text-white text-[10px] font-medium px-2 py-[2px] rounded-full leading-none shadow-sm">
                                      {t('products.variants.upsellMostChosen')}
                                    </span>
                                  )}
                                  <span className="w-4 h-4 rounded-full border-2 border-[#FF9800] flex items-center justify-center shrink-0">
                                    <span className="w-2 h-2 rounded-full bg-[#FF9800]" />
                                  </span>
                                  <span className="flex-1 min-w-0">
                                    <span className="block text-[13px] font-bold text-[#3E2723] leading-tight truncate">{u.label || t('products.variants.upsellPh')}</span>
                                    <span className="block text-[11px] text-[#3E2723]/70 leading-tight">{u.quantity || 1} {unitLabel}</span>
                                  </span>
                                  <span className="text-right shrink-0">
                                    <span className="block text-lg font-extrabold text-[#3E2723] leading-none mb-0.5 tabular-nums">{fmt(u.price)} <span className="text-[11px] font-bold text-[#3E2723]/60">{sym}</span></span>
                                    {compare > (u.price || 0) && (
                                      <span className="block text-[11px] text-[#3E2723]/45 line-through leading-none mb-0.5 tabular-nums">{fmt(compare)} {sym}</span>
                                    )}
                                    {savings > 0 && (
                                      <span className="inline-block text-[10px] font-extrabold text-[#2E7D32] leading-none bg-[#2E7D32]/10 px-1.5 py-0.5 rounded-full">{t('products.variants.upsellSave')} {fmt(savings)} {sym}</span>
                                    )}
                                  </span>
                                </div>
                              ) : (
                                <p className="text-[11px] text-[var(--admin-muted)] italic">{t('products.variants.upsellNoPreview')}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      <p className="text-[11px] text-[var(--admin-muted)] leading-snug">{t('products.variants.upsellHelp')}</p>
                      <button onClick={() => set('upsells', [...form.upsells, { label: '', quantity: 2, price: 0, unit: '' }])}
                        className="text-xs font-bold text-[#FF9800] hover:underline">{t('products.variants.upsellAdd')}</button>
                    </div>
                  </VariantSection>
                </div>
              )}

              {tab === 'seo' && (
                <div className="space-y-3">
                  <Field label={t('products.modal.metaTitle')}>
                    <input type="text" value={form.seo_title} onChange={(e) => set('seo_title', e.target.value)}
                      className="admin-input" />
                  </Field>
                  <Field label={t('products.modal.metaDesc')}>
                    <textarea value={form.seo_desc} onChange={(e) => set('seo_desc', e.target.value)}
                      rows={3} className="admin-input resize-none" />
                  </Field>
                  <Field label={t('products.modal.slug')}>
                    <input type="text" value={form.seo_slug} onChange={(e) => set('seo_slug', e.target.value)}
                      placeholder={t('products.modal.slugPh')} className="admin-input" />
                  </Field>
                  {(form.seo_slug || form.name) && (
                    <div className="rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] p-3 text-xs">
                      <p className="text-[#1a73e8] font-medium truncate">
                        caurishop.com/products/{form.seo_slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}
                      </p>
                      <p className="text-[var(--admin-text)] font-bold mt-0.5">{form.seo_title || form.name}</p>
                      <p className="text-[var(--admin-muted)] mt-0.5 line-clamp-2">{form.seo_desc}</p>
                    </div>
                  )}
                </div>
              )}

              {tab === 'settings' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-input)] px-4 py-3.5">
                    <div className="min-w-0">
                      <span className="block text-sm font-extrabold text-[var(--admin-text)]">{t('products.modal.hideNav')}</span>
                      <span className="block text-[11px] text-[var(--admin-muted)] mt-0.5 leading-relaxed">
                        {t('products.modal.hideNavHint')}
                      </span>
                    </div>
                    <ToggleSwitch enabled={form.hide_nav} onToggle={(v) => set('hide_nav', v)} />
                  </div>
                  <div className="rounded-xl bg-[#FF9800]/8 border border-[#FF9800]/20 p-3.5">
                    <p className="text-[11px] text-[var(--admin-text-soft)] leading-relaxed">
                      {t('products.modal.hideNavNote')}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] shrink-0">
              <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-bold text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)] transition">
                {t('products.modal.cancel')}
              </button>
              <button
                onClick={handleSave}
                disabled={saving || imageUploading || !form.name.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] disabled:opacity-60 active:scale-95 transition"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {saving ? t('products.modal.saving') : t('products.modal.save')}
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
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .admin-input::placeholder { color: var(--admin-muted); }
        .admin-input:focus {
          border-color: rgba(255,152,0,0.5);
          box-shadow: 0 0 0 3px rgba(255,152,0,0.12);
        }
      `}</style>
      <AnimatePresence>
        {aiGenerating && aiProgress && <DeepWorkOverlay progress={aiProgress} />}
      </AnimatePresence>
    </motion.div>
  );
}

// ── AI settings sub-panel — pick the provider + paste its API key. Stored in
// localStorage so generation works immediately, no rebuild. Back arrow returns
// to the Physical / Génération chooser.
function AiSettingsPanel({ onBack }: { onBack: () => void }) {
  const initial = getAiConfig();
  const [provider, setProvider] = useState<AiProvider>(initial.provider);
  const [apiKey, setApiKey] = useState(initial.apiKey);
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);

  function save() {
    setAiConfig({ provider, apiKey: apiKey.trim() });
    setSaved(true);
    setTimeout(() => { onBack(); }, 600);
  }

  return (
    <div className="flex-1 overflow-y-auto px-5 py-5 bg-[var(--admin-surface)]">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--admin-muted)] hover:text-[var(--admin-text)] mb-4 transition">
        <ArrowLeft className="w-4 h-4" /> Retour
      </button>

      <div className="rounded-2xl bg-gradient-to-br from-[#FF9800]/10 to-violet-500/10 border border-[#FF9800]/20 p-4 mb-4">
        <div className="flex items-center gap-2.5 mb-1">
          <KeyRound className="w-4 h-4 text-[#FF9800]" />
          <p className="text-sm font-extrabold text-[var(--admin-text)]">Connexion IA</p>
        </div>
        <p className="text-xs text-[var(--admin-muted)]">
          Choisis le modèle et colle sa clé API. La génération fonctionne immédiatement après l'enregistrement.
        </p>
      </div>

      <Field label="Modèle / fournisseur">
        <div className="grid grid-cols-1 gap-2">
          {AI_PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProvider(p.id)}
              className={[
                'flex items-center gap-3 p-3 rounded-xl border-2 text-left transition',
                provider === p.id
                  ? 'border-[#FF9800] bg-[#FF9800]/8'
                  : 'border-[var(--admin-border)] hover:border-[#FF9800]/40 hover:bg-[var(--admin-hover)]',
              ].join(' ')}
            >
              <span className={['w-4 h-4 rounded-full border-2 shrink-0', provider === p.id ? 'border-[#FF9800] bg-[#FF9800]' : 'border-[var(--admin-border)]'].join(' ')} />
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-bold text-[var(--admin-text)]">{p.label}</span>
                <span className="block text-[11px] text-[var(--admin-muted)]">{p.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </Field>

      <div className="mt-3">
        <Field label="Clé API">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Colle ta clé API ici…"
              className="admin-input pr-16 font-mono text-xs"
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[var(--admin-muted)] hover:text-[var(--admin-text)] uppercase"
            >
              {show ? 'Cacher' : 'Voir'}
            </button>
          </div>
        </Field>
        <p className="text-[10px] text-[var(--admin-muted)] mt-1.5 leading-relaxed">
          🔒 Stockée localement dans ce navigateur. Utilise une clé limitée à la génération.
          {provider !== 'openai' && ' Récupère ta clé Gemini sur aistudio.google.com.'}
        </p>
      </div>

      <button
        onClick={save}
        className="w-full mt-5 py-3 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md hover:from-[#E68A00] active:scale-[0.99] transition inline-flex items-center justify-center gap-2"
      >
        {saved ? <><Check className="w-4 h-4" /> Enregistré !</> : <>Enregistrer</>}
      </button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{label}</span>
      {children}
    </label>
  );
}

/** Compact labeled field used inside the upsell editor grid. */
function FieldMini({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-[10px] font-bold uppercase tracking-wide text-[var(--admin-muted)] mb-1 truncate">{label}</span>
      {children}
    </label>
  );
}

function VariantSection({
  label, emoji, enabled, onToggle, children,
}: { label: string; emoji: string; enabled: boolean; onToggle: (v: boolean) => void; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden bg-[var(--admin-input)]">
      <div className="flex items-center justify-between px-4 py-3">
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
            <div className="px-4 py-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface)]">{children}</div>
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

function SizeInput({ onAdd, placeholder }: { onAdd: (s: string) => void; placeholder: string }) {
  const [val, setVal] = useState('');
  return (
    <div className="flex gap-2">
      <input
        type="text" value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && val.trim()) { onAdd(val.trim()); setVal(''); e.preventDefault(); } }}
        placeholder={placeholder}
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

// ──────────────────────────────────────────────────────────────
// Deep Work — step-by-step AI pipeline progress UI
// ──────────────────────────────────────────────────────────────
const DEEP_WORK_STEPS: { stage: PipelineStage; label: string; sub: string }[] = [
  { stage: 'analyzing',  label: '1. Analyse du produit',           sub: 'Audience, douleurs, angles marketing' },
  { stage: 'gallery',    label: '2. Génération des images studio', sub: '4 photos premium 1:1' },
  { stage: 'meta',       label: '3. Titre, prix & offres',         sub: 'Copywriting premium FCFA' },
  { stage: 'landing',    label: '4. Landing page infographique',   sub: '3-5 bannières verticales' },
  { stage: 'assembling', label: '5. Assemblage du funnel',         sub: 'Empilement des bannières' },
];

function stageIndex(s: PipelineStage): number {
  const idx = DEEP_WORK_STEPS.findIndex((x) => x.stage === s);
  if (idx >= 0) return idx;
  if (s === 'done') return DEEP_WORK_STEPS.length;
  return -1;
}

function DeepWorkOverlay({ progress }: { progress: PipelineProgress }) {
  const current = stageIndex(progress.stage);
  const isError = progress.stage === 'error';
  const isDone = progress.stage === 'done';

  return (
    <motion.div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(10px)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="relative w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden shadow-2xl"
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
      >
        {/* Header with shimmer */}
        <div className="relative px-6 py-5 border-b border-[var(--admin-border)] bg-gradient-to-br from-violet-500/15 via-transparent to-[#FF9800]/15 overflow-hidden">
          <span aria-hidden="true" className="absolute -inset-x-12 -inset-y-8 bg-[radial-gradient(circle,rgba(255,152,0,0.18),transparent_60%)] cauri-shimmer pointer-events-none" />
          <div className="relative flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-[#FF9800] flex items-center justify-center text-white shadow-md">
              <Wand2 className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--admin-muted)]">Deep Work</p>
              <p className="text-sm font-extrabold text-[var(--admin-text)] leading-tight">
                {isError ? 'Pipeline incomplet' : isDone ? 'Produit généré ✨' : 'Génération du produit…'}
              </p>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="relative h-1.5 bg-[var(--admin-hover)] overflow-hidden">
          <motion.div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-violet-500 to-[#FF9800]"
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(2, Math.min(100, progress.percent))}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        </div>

        {/* Steps */}
        <div className="px-6 py-5 space-y-3">
          {DEEP_WORK_STEPS.map((step, i) => {
            const state =
              isError && i === current ? 'error'
              : i < current || isDone ? 'done'
              : i === current ? 'active'
              : 'pending';
            return (
              <div key={step.stage} className="flex items-start gap-3">
                <div
                  className={[
                    'shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold transition-all',
                    state === 'done'    ? 'bg-emerald-500 text-white'
                    : state === 'active' ? 'bg-[#FF9800] text-white'
                    : state === 'error'  ? 'bg-red-500 text-white'
                    : 'bg-[var(--admin-hover)] text-[var(--admin-muted)] border border-[var(--admin-border)]',
                  ].join(' ')}
                >
                  {state === 'done' ? <Check className="w-3.5 h-3.5" />
                    : state === 'active' ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : state === 'error' ? <X className="w-3.5 h-3.5" />
                    : i + 1}
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <p className={[
                    'text-sm font-bold leading-tight transition-colors',
                    state === 'pending' ? 'text-[var(--admin-muted)]' : 'text-[var(--admin-text)]',
                    state === 'active' ? 'text-[#FF9800]' : '',
                  ].join(' ')}>{step.label}</p>
                  <p className="text-[11px] text-[var(--admin-muted)] mt-0.5 leading-snug">
                    {state === 'active' && progress.detail ? progress.detail : step.sub}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--admin-border)] bg-[var(--admin-hover)]/40">
          <p className="text-[11px] text-[var(--admin-muted)] font-medium leading-snug">
            {isError
              ? 'Une étape a échoué — un funnel de secours a été assemblé. Vous pouvez ajuster manuellement.'
              : isDone
                ? 'Tous les champs sont auto-remplis. Vérifiez puis enregistrez.'
                : 'Priorité qualité premium · Cette opération peut prendre 30-90 secondes.'}
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
