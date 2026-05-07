import { useEffect, useRef, useState } from 'react';
import { Plus, Eye, Copy, BarChart2, Trash2, ChevronDown, Search, Package, Sparkles, Smartphone, Download } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { MOCK_PRODUCTS, AdminProduct } from '../data/mock';

export function ProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>(MOCK_PRODUCTS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);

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
    setProducts((arr) => arr.filter((p) => !selected.has(p.id)));
    setSelected(new Set());
  }
  function deleteOne(id: string) {
    setProducts((arr) => arr.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FF9800]/15 flex items-center justify-center">
            <Package className="w-5 h-5 text-[#FF9800]" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{products.length} produits</h2>
            <p className="text-xs text-[var(--admin-muted)] font-medium">Gérez votre catalogue en un clic.</p>
          </div>
        </div>

        <div ref={addRef} className="relative">
          <button
            onClick={() => setAddMenuOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-lg shadow-[#FF9800]/30 hover:from-[#E68A00] active:scale-95 transition"
          >
            <Plus className="w-4 h-4" />
            Ajouter un produit
            <ChevronDown className={['w-3.5 h-3.5 transition-transform', addMenuOpen ? 'rotate-180' : ''].join(' ')} />
          </button>
          {addMenuOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden z-30">
              <ul className="py-1">
                <AddOption icon={<Smartphone className="w-4 h-4" />} title="Produit physique" desc="Stock, livraison, COD." />
                <AddOption icon={<Download className="w-4 h-4" />} title="Produit numérique" desc="Téléchargement instantané." />
                <AddOption icon={<Copy className="w-4 h-4" />} title="Importer depuis Shopify / AliExpress" desc="Coller un lien produit." />
                <AddOption icon={<Sparkles className="w-4 h-4 text-[#FF9800]" />} title="Générer une landing page IA" desc="Page complète en 30 secondes." highlight />
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <Card padded={false}>
        <div className="p-3 flex items-center gap-2 flex-wrap border-b border-[var(--admin-border)]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit…"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/15 transition"
            />
          </div>
          {selected.size > 0 && (
            <>
              <span className="text-xs font-bold text-[var(--admin-muted)]">{selected.size} sélectionné{selected.size > 1 ? 's' : ''}</span>
              <button
                onClick={deleteSelected}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20 transition"
              >
                <Trash2 className="w-3.5 h-3.5" /> Supprimer
              </button>
            </>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-[var(--admin-muted)] border-b border-[var(--admin-border)]">
                <th className="px-4 py-3 w-10">
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-[#FF9800] cursor-pointer" />
                </th>
                <th className="px-2 py-3">Produit</th>
                <th className="px-2 py-3">Ventes</th>
                <th className="px-2 py-3">Vues</th>
                <th className="px-2 py-3">Prix</th>
                <th className="px-2 py-3">Statut</th>
                <th className="px-4 py-3 w-32 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-b border-[var(--admin-border)] last:border-0 hover:bg-[var(--admin-hover)] transition-colors">
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="accent-[#FF9800] cursor-pointer" />
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={p.image} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--admin-text)] truncate">{p.name}</p>
                        <p className="text-[11px] text-[var(--admin-muted)] capitalize">{p.type === 'physical' ? 'Physique' : 'Numérique'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-3 font-bold text-[var(--admin-text)] tabular-nums">{p.sales}</td>
                  <td className="px-2 py-3 font-medium text-[var(--admin-muted)] tabular-nums">{p.views.toLocaleString('fr-FR')}</td>
                  <td className="px-2 py-3 font-bold text-[var(--admin-text)] tabular-nums whitespace-nowrap">{p.price.toLocaleString('fr-FR')} <span className="text-[10px] text-[var(--admin-muted)]">FCFA</span></td>
                  <td className="px-2 py-3">
                    <StatusPill status={p.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <IconBtn label="Aperçu live" onClick={() => window.open(`/products/${p.id}`, '_blank')}>
                        <Eye className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn label="Dupliquer">
                        <Copy className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn label="Statistiques">
                        <BarChart2 className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn label="Supprimer" danger onClick={() => deleteOne(p.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function StatusPill({ status }: { status: AdminProduct['status'] }) {
  const map = {
    active: { label: 'Actif', color: '#10B981' },
    draft: { label: 'Brouillon', color: '#6B7280' },
    archived: { label: 'Archivé', color: '#F59E0B' },
  } as const;
  const m = map[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ color: m.color, backgroundColor: m.color + '18' }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: m.color }} />
      {m.label}
    </span>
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
