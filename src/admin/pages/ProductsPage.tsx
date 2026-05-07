import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus, Eye, Copy, BarChart2, Trash2, ChevronDown, Search, Package,
  Sparkles, Smartphone, Download, X, Save, ToggleLeft, ToggleRight,
  ImagePlus, Edit2, Loader2,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { AdminProduct } from '../data/mock';
import { fetchProducts, updateProductDB, deleteProductDB } from '../data/db';
import { useLocale } from '../contexts/LocaleContext';

type ProductStatus = AdminProduct['status'];

interface EditState {
  name: string;
  price: string;
  originalPrice: string;
  sku: string;
  quantity: string;
  status: ProductStatus;
  description: string;
  seoTitle: string;
  seoDesc: string;
  seoSlug: string;
  image: string;
}

function toEditState(p: AdminProduct): EditState {
  return {
    name: p.name,
    price: String(p.price),
    originalPrice: String(Math.round(p.price * 1.25)),
    sku: `SKU-${p.id.toUpperCase()}`,
    quantity: String(Math.max(0, 100 - p.sales)),
    status: p.status,
    description: `${p.name} — produit de haute qualité. Livraison rapide partout au Maroc.`,
    seoTitle: p.name,
    seoDesc: `Achetez ${p.name} au meilleur prix. Livraison gratuite.`,
    seoSlug: p.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
    image: p.image,
  };
}

export function ProductsPage() {
  const { t } = useLocale();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<AdminProduct | null>(null);
  const [editState, setEditState] = useState<EditState | null>(null);
  const [editTab, setEditTab] = useState<'info' | 'media' | 'seo'>('info');
  const [saving, setSaving] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);

  // Load products from Supabase on mount
  useEffect(() => {
    fetchProducts().then((data) => { setProducts(data); setLoading(false); });
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (addRef.current && !addRef.current.contains(e.target as Node)) setAddMenuOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  const filtered = products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
  const allSelected = filtered.length > 0 && filtered.every((p) => selected.has(p.id));

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(filtered.map((p) => p.id)));
  }
  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  }
  function deleteSelected() {
    const ids: string[] = Array.from(selected);
    if (ids.length === 0) return;
    if (!confirm(`Supprimer ${ids.length} produit(s) définitivement ? Ils seront aussi retirés du store.`)) return;
    setProducts((arr) => arr.filter((p) => !selected.has(p.id)));
    setSelected(new Set());
    ids.forEach((id) => void deleteProductDB(id));
  }
  function deleteOne(id: string) {
    if (!confirm('Supprimer ce produit définitivement ? Il sera aussi retiré du store.')) return;
    setProducts((arr) => arr.filter((p) => p.id !== id));
    void deleteProductDB(id);
  }
  function openEdit(p: AdminProduct) {
    setEditProduct(p);
    setEditState(toEditState(p));
    setEditTab('info');
  }
  function closeEdit() {
    setEditProduct(null);
    setEditState(null);
  }

  async function saveEdit() {
    if (!editProduct || !editState) return;
    setSaving(true);
    const updates = {
      name: editState.name,
      image: editState.image,
      price: parseInt(editState.price) || editProduct.price,
      original_price: parseInt(editState.originalPrice) || 0,
      status: editState.status,
      sku: editState.sku,
      description: editState.description,
      seo_title: editState.seoTitle,
      seo_desc: editState.seoDesc,
      seo_slug: editState.seoSlug,
    };
    await updateProductDB(editProduct.id, updates);
    setProducts((arr) =>
      arr.map((p) =>
        p.id === editProduct.id
          ? { ...p, name: updates.name, price: updates.price, status: updates.status, image: updates.image }
          : p,
      ),
    );
    setSaving(false);
    closeEdit();
  }

  function updateEdit<K extends keyof EditState>(key: K, val: EditState[K]) {
    setEditState((s) => s ? { ...s, [key]: val } : s);
  }

  const STATUS_MAP: Record<ProductStatus, { label: string; color: string }> = {
    active: { label: t('products.status.active'), color: '#10B981' },
    draft: { label: t('products.status.draft'), color: '#6B7280' },
    archived: { label: t('products.status.archived'), color: '#F59E0B' },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-[var(--admin-muted)]">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-sm font-medium">{t('common.loading')}</span>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#FF9800]/15 flex items-center justify-center">
              <Package className="w-5 h-5 text-[#FF9800]" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">
                {products.length} {t('products.count')}
              </h2>
              <p className="text-xs text-[var(--admin-muted)] font-medium">{t('products.subtitle')}</p>
            </div>
          </div>

          <div ref={addRef} className="relative">
            <button
              onClick={() => setAddMenuOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-lg shadow-[#FF9800]/30 hover:from-[#E68A00] active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              {t('products.add')}
              <ChevronDown className={['w-3.5 h-3.5 transition-transform', addMenuOpen ? 'rotate-180' : ''].join(' ')} />
            </button>
            {addMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden z-30">
                <ul className="py-1">
                  <AddOption icon={<Smartphone className="w-4 h-4" />} title={t('products.addPhysical')} desc={t('products.addPhysicalDesc')} />
                  <AddOption icon={<Download className="w-4 h-4" />} title={t('products.addDigital')} desc={t('products.addDigitalDesc')} />
                  <AddOption icon={<Copy className="w-4 h-4" />} title={t('products.importShopify')} desc={t('products.importShopifyDesc')} />
                  <AddOption icon={<Sparkles className="w-4 h-4 text-[#FF9800]" />} title={t('products.aiLanding')} desc={t('products.aiLandingDesc')} highlight />
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Toolbar + Table */}
        <Card padded={false}>
          <div className="p-3 flex items-center gap-2 flex-wrap border-b border-[var(--admin-border)]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('products.search')}
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/15 transition"
              />
            </div>
            {selected.size > 0 && (
              <>
                <span className="text-xs font-bold text-[var(--admin-muted)]">{selected.size} {t('products.selected')}</span>
                <button
                  onClick={deleteSelected}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {t('common.delete')}
                </button>
              </>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-[var(--admin-muted)] border-b border-[var(--admin-border)]">
                  <th className="px-4 py-3 w-10">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-[#FF9800] cursor-pointer" />
                  </th>
                  <th className="px-2 py-3">{t('products.col.product')}</th>
                  <th className="px-2 py-3">{t('products.col.sales')}</th>
                  <th className="px-2 py-3">{t('products.col.views')}</th>
                  <th className="px-2 py-3">{t('products.col.price')}</th>
                  <th className="px-2 py-3">{t('products.col.status')}</th>
                  <th className="px-4 py-3 w-36 text-right">{t('products.col.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const s = STATUS_MAP[p.status];
                  return (
                    <tr
                      key={p.id}
                      onClick={() => openEdit(p)}
                      className="border-b border-[var(--admin-border)] last:border-0 hover:bg-[var(--admin-hover)] transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="accent-[#FF9800] cursor-pointer" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img src={p.image} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                          <div className="min-w-0">
                            <p className="font-bold text-[var(--admin-text)] truncate">{p.name}</p>
                            <p className="text-[11px] text-[var(--admin-muted)] capitalize">
                              {p.type === 'physical' ? t('products.physical') : t('products.digital')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3 font-bold text-[var(--admin-text)] tabular-nums">{p.sales}</td>
                      <td className="px-2 py-3 font-medium text-[var(--admin-muted)] tabular-nums">{p.views.toLocaleString('fr-FR')}</td>
                      <td className="px-2 py-3 font-bold text-[var(--admin-text)] tabular-nums whitespace-nowrap">
                        {p.price.toLocaleString('fr-FR')} <span className="text-[10px] text-[var(--admin-muted)]">FCFA</span>
                      </td>
                      <td className="px-2 py-3">
                        <span
                          className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                          style={{ color: s.color, backgroundColor: s.color + '18' }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                          {s.label}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <IconBtn label={t('products.edit')} onClick={() => openEdit(p)}>
                            <Edit2 className="w-3.5 h-3.5" />
                          </IconBtn>
                          <IconBtn label={t('products.preview')} onClick={() => window.open(`/products/${p.id}`, '_blank')}>
                            <Eye className="w-3.5 h-3.5" />
                          </IconBtn>
                          <IconBtn label={t('products.duplicate')}>
                            <Copy className="w-3.5 h-3.5" />
                          </IconBtn>
                          <IconBtn label={t('products.stats')}>
                            <BarChart2 className="w-3.5 h-3.5" />
                          </IconBtn>
                          <IconBtn label={t('products.delete')} danger onClick={() => deleteOne(p.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </IconBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Product Edit Modal */}
      <AnimatePresence>
        {editProduct && editState && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeEdit}
            />
            {/* Drawer panel */}
            <motion.div
              className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-[var(--admin-surface)] shadow-2xl flex flex-col"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320, mass: 0.9 }}
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--admin-border)]">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={editState.image} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('products.editTitle')}</p>
                    <p className="font-extrabold text-[var(--admin-text)] truncate">{editProduct.name}</p>
                  </div>
                </div>
                <button
                  onClick={closeEdit}
                  className="p-2 rounded-xl text-[var(--admin-muted)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)] transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1 px-5 py-2 border-b border-[var(--admin-border)] bg-[var(--admin-bg)]">
                {(['info', 'media', 'seo'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setEditTab(tab)}
                    className={[
                      'px-3 py-1.5 rounded-lg text-xs font-bold transition-colors capitalize',
                      editTab === tab
                        ? 'bg-[#FF9800] text-white shadow-sm shadow-[#FF9800]/30'
                        : 'text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)]',
                    ].join(' ')}
                  >
                    {tab === 'info' ? 'Informations' : tab === 'media' ? t('products.images') : 'SEO'}
                  </button>
                ))}
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {editTab === 'info' && (
                  <>
                    {/* Title + Status */}
                    <EField label={t('products.title')}>
                      <input
                        type="text"
                        value={editState.name}
                        onChange={(e) => updateEdit('name', e.target.value)}
                        className="admin-input"
                      />
                    </EField>

                    {/* Description */}
                    <EField label={t('products.description')}>
                      <textarea
                        rows={4}
                        value={editState.description}
                        onChange={(e) => updateEdit('description', e.target.value)}
                        className="admin-input resize-none"
                      />
                    </EField>

                    {/* Pricing */}
                    <div className="grid grid-cols-2 gap-3">
                      <EField label={t('products.price')}>
                        <input
                          type="number"
                          value={editState.price}
                          onChange={(e) => updateEdit('price', e.target.value)}
                          className="admin-input"
                        />
                      </EField>
                      <EField label={t('products.originalPrice')}>
                        <input
                          type="number"
                          value={editState.originalPrice}
                          onChange={(e) => updateEdit('originalPrice', e.target.value)}
                          className="admin-input"
                        />
                      </EField>
                    </div>

                    {/* SKU + Quantity */}
                    <div className="grid grid-cols-2 gap-3">
                      <EField label={t('products.sku')}>
                        <input
                          type="text"
                          value={editState.sku}
                          onChange={(e) => updateEdit('sku', e.target.value)}
                          className="admin-input"
                        />
                      </EField>
                      <EField label={t('products.quantity')}>
                        <input
                          type="number"
                          value={editState.quantity}
                          onChange={(e) => updateEdit('quantity', e.target.value)}
                          className="admin-input"
                        />
                      </EField>
                    </div>

                    {/* Status toggle */}
                    <EField label={t('products.col.status')}>
                      <div className="flex flex-wrap gap-2">
                        {(['active', 'draft', 'archived'] as const).map((s) => (
                          <button
                            key={s}
                            onClick={() => updateEdit('status', s)}
                            className={[
                              'px-3 py-1.5 rounded-xl text-xs font-bold transition-all border',
                              editState.status === s
                                ? 'border-[#FF9800] bg-[#FF9800]/10 text-[#FF9800]'
                                : 'border-[var(--admin-border)] text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)]',
                            ].join(' ')}
                          >
                            {s === 'active' ? t('products.status.active') : s === 'draft' ? t('products.status.draft') : t('products.status.archived')}
                          </button>
                        ))}
                      </div>
                    </EField>

                    {/* Publish toggle */}
                    <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--admin-hover)] border border-[var(--admin-border)]">
                      <div>
                        <p className="text-sm font-bold text-[var(--admin-text)]">
                          {editState.status === 'active' ? t('products.publish') : t('products.unpublish')}
                        </p>
                        <p className="text-[11px] text-[var(--admin-muted)]">
                          {editState.status === 'active' ? 'Visible sur la boutique' : 'Masqué des clients'}
                        </p>
                      </div>
                      <button onClick={() => updateEdit('status', editState.status === 'active' ? 'draft' : 'active')}>
                        {editState.status === 'active'
                          ? <ToggleRight className="w-9 h-9 text-[#FF9800]" />
                          : <ToggleLeft className="w-9 h-9 text-[var(--admin-muted)]" />
                        }
                      </button>
                    </div>
                  </>
                )}

                {editTab === 'media' && (
                  <>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('products.images')}</p>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="relative group aspect-square rounded-xl overflow-hidden border-2 border-[#FF9800] bg-[var(--admin-hover)]">
                        <img src={editState.image} alt="" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                          <p className="text-white text-[10px] font-bold">Principale</p>
                        </div>
                      </div>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <button
                          key={i}
                          className="aspect-square rounded-xl border-2 border-dashed border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-muted)] hover:border-[#FF9800]/50 hover:text-[#FF9800] transition"
                        >
                          <ImagePlus className="w-6 h-6" />
                        </button>
                      ))}
                    </div>
                    <EField label="URL de l'image principale">
                      <input
                        type="url"
                        value={editState.image}
                        onChange={(e) => updateEdit('image', e.target.value)}
                        className="admin-input"
                        placeholder="https://…"
                      />
                    </EField>
                  </>
                )}

                {editTab === 'seo' && (
                  <>
                    <EField label={t('products.seoTitle')}>
                      <input
                        type="text"
                        value={editState.seoTitle}
                        onChange={(e) => updateEdit('seoTitle', e.target.value)}
                        className="admin-input"
                      />
                    </EField>
                    <EField label={t('products.seoDesc')}>
                      <textarea
                        rows={3}
                        value={editState.seoDesc}
                        onChange={(e) => updateEdit('seoDesc', e.target.value)}
                        className="admin-input resize-none"
                      />
                    </EField>
                    <EField label={t('products.seoSlug')}>
                      <div className="flex items-center rounded-xl overflow-hidden border border-[var(--admin-border)]">
                        <span className="px-3 py-2.5 bg-[var(--admin-hover)] text-xs text-[var(--admin-muted)] font-medium border-r border-[var(--admin-border)] whitespace-nowrap">/products/</span>
                        <input
                          type="text"
                          value={editState.seoSlug}
                          onChange={(e) => updateEdit('seoSlug', e.target.value)}
                          className="flex-1 px-3 py-2.5 text-sm bg-[var(--admin-input)] text-[var(--admin-text)] outline-none"
                        />
                      </div>
                    </EField>

                    {/* SEO preview */}
                    <div className="rounded-xl border border-[var(--admin-border)] p-4 bg-[var(--admin-hover)] space-y-1">
                      <p className="text-[10px] uppercase font-bold tracking-wider text-[var(--admin-muted)]">Aperçu Google</p>
                      <p className="text-blue-500 font-bold text-sm">{editState.seoTitle || editState.name}</p>
                      <p className="text-emerald-600 text-[11px]">https://cauri.shop/products/{editState.seoSlug}</p>
                      <p className="text-[var(--admin-muted)] text-xs leading-relaxed">{editState.seoDesc}</p>
                    </div>
                  </>
                )}
              </div>

              {/* Footer actions */}
              <div className="p-5 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-end gap-3">
                <button
                  onClick={closeEdit}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--admin-text)] bg-[var(--admin-hover)] hover:bg-[var(--admin-border)] transition"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={saveEdit}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] disabled:opacity-70 active:scale-95 transition"
                >
                  {saving ? (
                    <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {t('products.saveChanges')}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* CSS helper class injected via style */}
      <style>{`.admin-input { width: 100%; padding: 0.5rem 0.75rem; border-radius: 0.75rem; background: var(--admin-input); border: 1px solid var(--admin-border); color: var(--admin-text); font-size: 0.875rem; outline: none; transition: border-color 0.15s; } .admin-input:focus { border-color: rgba(255,152,0,0.5); box-shadow: 0 0 0 4px rgba(255,152,0,0.12); }`}</style>
    </>
  );
}

function EField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function IconBtn({ children, label, danger, onClick }: { children: React.ReactNode; label: string; danger?: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={[
        'w-7 h-7 rounded-lg flex items-center justify-center transition-colors active:scale-90',
        danger
          ? 'text-red-500/80 hover:text-red-600 hover:bg-red-500/10'
          : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)]',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

function AddOption({ icon, title, desc, highlight }: { icon: React.ReactNode; title: string; desc: string; highlight?: boolean }) {
  return (
    <li>
      <button
        className={[
          'w-full px-3 py-2.5 flex items-start gap-3 text-left hover:bg-[var(--admin-hover)] transition-colors',
          highlight ? 'bg-[#FF9800]/5' : '',
        ].join(' ')}
      >
        <span className="w-8 h-8 rounded-lg bg-[var(--admin-hover)] text-[var(--admin-text)] flex items-center justify-center shrink-0 mt-0.5">{icon}</span>
        <span className="min-w-0">
          <span className="block text-sm font-bold text-[var(--admin-text)]">{title}</span>
          <span className="block text-[11px] text-[var(--admin-muted)] font-medium">{desc}</span>
        </span>
      </button>
    </li>
  );
}
