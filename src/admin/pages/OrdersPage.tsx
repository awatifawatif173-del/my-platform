import { useMemo, useState } from 'react';
import { RefreshCw, Trash2, ChevronDown, Search, ShoppingCart } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { MOCK_ORDERS, ORDER_STATUSES, OrderStatus, AdminOrder } from '../data/mock';

export function OrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>(MOCK_ORDERS);
  const [activeStatus, setActiveStatus] = useState<OrderStatus | 'all'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const counts = useMemo(() => {
    const c: Partial<Record<OrderStatus, number>> = {};
    for (const o of orders) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [orders]);

  const filtered = orders.filter((o) => {
    if (activeStatus !== 'all' && o.status !== activeStatus) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.id.toLowerCase().includes(q) ||
        o.market.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const allSelected = filtered.length > 0 && filtered.every((o) => selected.has(o.id));

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(filtered.map((o) => o.id)));
  }
  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  }
  function bulkDelete() {
    setOrders((arr) => arr.filter((o) => !selected.has(o.id)));
    setSelected(new Set());
  }
  function bulkUpdate(status: OrderStatus) {
    setOrders((arr) => arr.map((o) => (selected.has(o.id) ? { ...o, status } : o)));
    setSelected(new Set());
  }
  function refresh() {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 flex items-center justify-center">
            <ShoppingCart className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{orders.length} commandes</h2>
            <p className="text-xs text-[var(--admin-muted)] font-medium">Pipeline paiement à la livraison.</p>
          </div>
        </div>
        <button
          onClick={refresh}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
        >
          <RefreshCw className={['w-4 h-4', refreshing ? 'animate-spin text-[#FF9800]' : ''].join(' ')} />
          Rafraîchir
        </button>
      </div>

      {/* Status pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <PillButton active={activeStatus === 'all'} onClick={() => setActiveStatus('all')} count={orders.length} color="#FF9800" label="Toutes" />
        {ORDER_STATUSES.map((s) => (
          <PillButton
            key={s.code}
            active={activeStatus === s.code}
            onClick={() => setActiveStatus(s.code)}
            count={counts[s.code] ?? 0}
            color={s.color}
            label={s.label}
          />
        ))}
      </div>

      {/* Toolbar + Table */}
      <Card padded={false}>
        <div className="p-3 flex items-center gap-2 flex-wrap border-b border-[var(--admin-border)]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher commande, nom, téléphone…"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/15 transition"
            />
          </div>
          {selected.size > 0 && (
            <>
              <span className="text-xs font-bold text-[var(--admin-muted)]">{selected.size} sélectionnée{selected.size > 1 ? 's' : ''}</span>
              <UpdateStatusMenu onPick={bulkUpdate} />
              <button
                onClick={bulkDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20 transition"
              >
                <Trash2 className="w-3.5 h-3.5" /> Supprimer
              </button>
            </>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-[var(--admin-muted)] border-b border-[var(--admin-border)]">
                <th className="px-3 py-3 w-10">
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-[#FF9800] cursor-pointer" />
                </th>
                <th className="px-2 py-3">Commande</th>
                <th className="px-2 py-3">Date</th>
                <th className="px-2 py-3">Statut</th>
                <th className="px-2 py-3">Paiement</th>
                <th className="px-2 py-3">Articles</th>
                <th className="px-2 py-3">Client</th>
                <th className="px-2 py-3">Téléphone</th>
                <th className="px-2 py-3">Marché</th>
                <th className="px-3 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const status = ORDER_STATUSES.find((s) => s.code === o.status)!;
                const date = new Date(o.date);
                return (
                  <tr key={o.id} className="border-b border-[var(--admin-border)] last:border-0 hover:bg-[var(--admin-hover)] transition-colors">
                    <td className="px-3 py-3">
                      <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} className="accent-[#FF9800] cursor-pointer" />
                    </td>
                    <td className="px-2 py-3 font-bold text-[var(--admin-text)] whitespace-nowrap">{o.id}</td>
                    <td className="px-2 py-3 text-[var(--admin-muted)] whitespace-nowrap text-xs">
                      {date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} · {date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-2 py-3">
                      <span
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                        style={{ color: status.color, backgroundColor: status.color + '20' }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: status.color }} />
                        {status.label}
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        Non payé · COD
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center -space-x-2 group/items relative">
                        {o.items.slice(0, 3).map((it, i) => (
                          <img
                            key={i}
                            src={it.image}
                            alt=""
                            className="w-8 h-8 rounded-lg object-cover border-2 border-[var(--admin-surface)] transition-transform group-hover/items:scale-105"
                          />
                        ))}
                        {/* Hover preview */}
                        <div className="absolute left-0 top-full mt-2 w-56 z-20 opacity-0 group-hover/items:opacity-100 pointer-events-none transition-opacity">
                          <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl p-2 space-y-1">
                            {o.items.map((it, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <img src={it.image} alt="" className="w-8 h-8 rounded object-cover" />
                                <p className="text-xs font-bold text-[var(--admin-text)] truncate">{it.name}</p>
                                <span className="ml-auto text-[10px] font-bold text-[var(--admin-muted)]">×{it.qty}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-3 font-bold text-[var(--admin-text)] truncate max-w-[180px]">{o.customerName}</td>
                    <td className="px-2 py-3 text-[var(--admin-muted)] tabular-nums whitespace-nowrap">{o.customerPhone}</td>
                    <td className="px-2 py-3 text-[var(--admin-muted)]">{o.market}</td>
                    <td className="px-3 py-3 text-right font-extrabold text-[var(--admin-text)] tabular-nums whitespace-nowrap">
                      {o.total.toLocaleString('fr-FR')} <span className="text-[10px] text-[var(--admin-muted)]">FCFA</span>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-sm text-[var(--admin-muted)] font-medium">
                    Aucune commande pour ce filtre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function PillButton({ active, onClick, count, color, label }: { active: boolean; onClick: () => void; count: number; color: string; label: string }) {
  return (
    <button
      onClick={onClick}
      className={[
        'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border',
        active
          ? 'text-white border-transparent shadow-md'
          : 'text-[var(--admin-text)] bg-[var(--admin-surface)] border-[var(--admin-border)] hover:bg-[var(--admin-hover)]',
      ].join(' ')}
      style={active ? { backgroundColor: color, boxShadow: `0 6px 18px -6px ${color}80` } : undefined}
    >
      <span>{label}</span>
      <span className={['text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-full', active ? 'bg-white/25' : 'bg-[var(--admin-hover)]'].join(' ')}>
        {count}
      </span>
    </button>
  );
}

function UpdateStatusMenu({ onPick }: { onPick: (s: OrderStatus) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FF9800] text-white hover:bg-[#E68A00] active:scale-95 transition"
      >
        Mettre à jour <ChevronDown className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xl overflow-hidden z-30 max-h-[280px] overflow-y-auto">
          {ORDER_STATUSES.map((s) => (
            <button
              key={s.code}
              onClick={() => { onPick(s.code); setOpen(false); }}
              className="w-full px-3 py-2 flex items-center gap-2 text-xs font-bold text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition-colors text-left"
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
