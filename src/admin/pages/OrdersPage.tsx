import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Trash2, ChevronDown, Search, ShoppingCart, X, Phone, MapPin, Package, Clock, Check, Loader2, Home, Send } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ORDER_STATUSES, OrderStatus, AdminOrder } from '../data/mock';
import { fetchOrders, updateOrderStatusDB, subscribeToOrders, deleteOrderDB, deleteOrdersDB } from '../data/db';
import { useLocale } from '../contexts/LocaleContext';
import { flagEmoji, countryFromMarket } from '../../lib/flags';
import { ExportButton } from '../components/ExportButton';
import type { ExportColumn } from '../lib/export';

const ORDER_EXPORT_COLUMNS: ExportColumn<AdminOrder>[] = [
  { header: 'Réf', value: (o) => o.id },
  { header: 'Date', value: (o) => new Date(o.date).toLocaleString('fr-FR') },
  { header: 'Statut', value: (o) => ORDER_STATUSES.find((s) => s.code === o.status)?.label ?? o.status },
  { header: 'Paiement', value: () => 'COD' },
  { header: 'Client', value: (o) => o.customerName },
  { header: 'Téléphone', value: (o) => o.customerPhone },
  { header: 'Email', value: (o) => o.customerEmail },
  { header: 'Ville / Marché', value: (o) => o.market },
  { header: 'Adresse', value: (o) => o.address ?? '' },
  { header: 'Articles', value: (o) => o.items.map((i) => (i.qty > 1 ? `${i.name} x${i.qty}` : i.name)).join(' | ') },
  { header: 'Total (FCFA)', value: (o) => o.total },
  { header: 'Livraison', value: (o) => o.shippingStatus ?? '' },
  { header: 'Réf transporteur', value: (o) => o.shippingRef ?? '' },
];

export function OrdersPage() {
  const { t } = useLocale();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState<OrderStatus | 'all'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [detailOrder, setDetailOrder] = useState<AdminOrder | null>(null);
  const [forwarding, setForwarding] = useState<string | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  // Initial fetch
  useEffect(() => {
    fetchOrders().then((data) => { setOrders(data); setLoading(false); });
  }, []);

  // Realtime subscription — new inserts arrive instantly
  useEffect(() => {
    const unsub = subscribeToOrders((newOrder) => {
      setOrders((prev) => {
        if (prev.some((o) => o.id === newOrder.id)) return prev;
        return [newOrder, ...prev];
      });
    });
    // Also handle updates from the detail panel (same tab)
    const handler = (e: Event) => {
      const updated = (e as CustomEvent<AdminOrder>).detail;
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    };
    window.addEventListener('cauri:order-updated', handler);
    return () => {
      unsub();
      window.removeEventListener('cauri:order-updated', handler);
    };
  }, []);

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
    const ids: string[] = Array.from(selected);
    if (ids.length === 0) return;
    if (!confirm(`Supprimer ${ids.length} commande(s) définitivement ? Cette action est irréversible.`)) return;
    setOrders((arr) => arr.filter((o) => !selected.has(o.id)));
    setSelected(new Set());
    void deleteOrdersDB(ids);
  }
  function deleteSingleOrder(id: string) {
    if (!confirm('Supprimer cette commande définitivement ?')) return;
    setOrders((arr) => arr.filter((o) => o.id !== id));
    if (detailOrder?.id === id) setDetailOrder(null);
    void deleteOrderDB(id);
  }
  function bulkUpdate(status: OrderStatus) {
    const ids: string[] = Array.from(selected);
    setOrders((arr) => arr.map((o) => (selected.has(o.id) ? { ...o, status } : o)));
    setSelected(new Set());
    ids.forEach((id) => void updateOrderStatusDB(id, status));
  }
  function updateSingleStatus(id: string, status: OrderStatus) {
    setOrders((arr) => arr.map((o) => (o.id === id ? { ...o, status } : o)));
    if (detailOrder?.id === id) setDetailOrder((o) => o ? { ...o, status } : o);
    void updateOrderStatusDB(id, status);
  }
  function refresh() {
    setRefreshing(true);
    fetchOrders().then((data) => { setOrders(data); setRefreshing(false); });
  }

  /** Manually (re)forward an order to the COD Network carrier. */
  async function forwardOrder(id: string) {
    setForwarding(id);
    try {
      const res = await fetch('/api/shipping/forward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: id }),
      });
      const j = await res.json().catch(() => ({} as Record<string, unknown>));
      const patch: Partial<AdminOrder> = j.ok
        ? { shippingStatus: 'sent', shippingRef: (j.ref as string) ?? undefined, shippingError: undefined }
        : { shippingStatus: 'failed', shippingError: (j.error as string) ?? `HTTP ${res.status}` };
      setOrders((arr) => arr.map((o) => (o.id === id ? { ...o, ...patch } : o)));
      setDetailOrder((o) => (o && o.id === id ? { ...o, ...patch } : o));
    } catch {
      const patch: Partial<AdminOrder> = { shippingStatus: 'failed', shippingError: 'Réseau indisponible' };
      setOrders((arr) => arr.map((o) => (o.id === id ? { ...o, ...patch } : o)));
      setDetailOrder((o) => (o && o.id === id ? { ...o, ...patch } : o));
    } finally {
      setForwarding(null);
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

  return (
    <>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">
                {orders.length} {t('orders.count')}
              </h2>
              <p className="text-xs text-[var(--admin-muted)] font-medium">{t('orders.subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ExportButton rows={filtered} columns={ORDER_EXPORT_COLUMNS} filename="commandes" title="Commandes" />
            <button
              onClick={refresh}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
            >
              <RefreshCw className={['w-4 h-4', refreshing ? 'animate-spin text-[#FF9800]' : ''].join(' ')} />
              {t('orders.refresh')}
            </button>
          </div>
        </div>

        {/* Status pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <PillButton active={activeStatus === 'all'} onClick={() => setActiveStatus('all')} count={orders.length} color="#FF9800" label={t('orders.all')} />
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
                placeholder={t('orders.search')}
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/15 transition"
              />
            </div>
            {selected.size > 0 && (
              <>
                <span className="text-xs font-bold text-[var(--admin-muted)]">{selected.size} sélectionnée{selected.size > 1 ? 's' : ''}</span>
                <UpdateStatusMenu onPick={bulkUpdate} label={t('orders.bulkUpdate')} />
                <button
                  onClick={bulkDelete}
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
                  <th className="px-3 py-3 w-10">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-[#FF9800] cursor-pointer" />
                  </th>
                  <th className="px-2 py-3">{t('orders.col.order')}</th>
                  <th className="px-2 py-3">{t('orders.col.date')}</th>
                  <th className="px-2 py-3">{t('orders.col.status')}</th>
                  <th className="px-2 py-3">{t('orders.col.payment')}</th>
                  <th className="px-2 py-3">{t('orders.col.items')}</th>
                  <th className="px-2 py-3">{t('orders.col.customer')}</th>
                  <th className="px-2 py-3">{t('orders.col.phone')}</th>
                  <th className="px-2 py-3">{t('orders.col.market')}</th>
                  <th className="px-3 py-3 text-right">{t('orders.col.total')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const status = ORDER_STATUSES.find((s) => s.code === o.status)!;
                  const date = new Date(o.date);
                  const isNew = date.getTime() > Date.now() - 5 * 60 * 1000;
                  return (
                    <tr
                      key={o.id}
                      onClick={() => setDetailOrder(o)}
                      className={[
                        'border-b border-[var(--admin-border)] last:border-0 hover:bg-[var(--admin-hover)] transition-colors cursor-pointer',
                        isNew ? 'bg-emerald-500/5' : '',
                      ].join(' ')}
                    >
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} className="accent-[#FF9800] cursor-pointer" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[var(--admin-text)] whitespace-nowrap">{o.id}</span>
                          {isNew && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 animate-pulse whitespace-nowrap">
                              NEW
                            </span>
                          )}
                        </div>
                      </td>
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
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600">
                          {t('orders.cod')}
                        </span>
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-center -space-x-2 group/items relative">
                          {o.items.slice(0, 3).map((it, i) => (
                            it.image ? (
                              <img key={i} src={it.image} alt="" className="w-8 h-8 rounded-lg object-cover border-2 border-[var(--admin-surface)]" />
                            ) : (
                              <div key={i} className="w-8 h-8 rounded-lg bg-[var(--admin-hover)] border-2 border-[var(--admin-surface)] flex items-center justify-center text-xs">🛍</div>
                            )
                          ))}
                          <div className="absolute left-0 top-full mt-2 w-56 z-20 opacity-0 group-hover/items:opacity-100 pointer-events-none transition-opacity">
                            <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl p-2 space-y-1">
                              {o.items.map((it, i) => (
                                <div key={i} className="flex items-center gap-2">
                                  {it.image && <img src={it.image} alt="" className="w-8 h-8 rounded object-cover" />}
                                  <p className="text-xs font-bold text-[var(--admin-text)] truncate">{it.name}</p>
                                  <span className="ml-auto text-[10px] font-bold text-[var(--admin-muted)]">×{it.qty}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3 font-bold text-[var(--admin-text)] truncate max-w-[160px]">{o.customerName}</td>
                      <td className="px-2 py-3 text-[var(--admin-muted)] tabular-nums whitespace-nowrap">{o.customerPhone}</td>
                      <td className="px-2 py-3 text-[var(--admin-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-base leading-none">{flagEmoji(countryFromMarket(o.market))}</span>
                          {o.market}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-extrabold text-[var(--admin-text)] tabular-nums whitespace-nowrap">
                        {o.total.toLocaleString('fr-FR')} <span className="text-[10px] text-[var(--admin-muted)]">FCFA</span>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-sm text-[var(--admin-muted)] font-medium">
                      {t('orders.noOrders')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Order detail panel */}
      <AnimatePresence>
        {detailOrder && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailOrder(null)}
            />
            <motion.div
              className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[var(--admin-surface)] shadow-2xl flex flex-col"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320, mass: 0.9 }}
            >
              {/* Panel header */}
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--admin-border)]">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('orders.detail.title')}</p>
                  <p className="font-extrabold text-[var(--admin-text)] text-lg">{detailOrder.id}</p>
                </div>
                <button onClick={() => setDetailOrder(null)} className="p-2 rounded-xl text-[var(--admin-muted)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)] transition">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Status badge */}
                {(() => {
                  const status = ORDER_STATUSES.find((s) => s.code === detailOrder.status)!;
                  return (
                    <div className="flex items-center justify-between p-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-hover)]">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('orders.detail.status')}</p>
                        <span
                          className="inline-flex items-center gap-1.5 text-sm font-bold px-3 py-1 rounded-full mt-1"
                          style={{ color: status.color, backgroundColor: status.color + '20' }}
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: status.color }} />
                          {status.label}
                        </span>
                      </div>
                      <UpdateStatusMenu
                        onPick={(s) => updateSingleStatus(detailOrder.id, s)}
                        label={t('orders.detail.updateStatus')}
                      />
                    </div>
                  );
                })()}

                {/* Customer info */}
                <DetailSection title={t('orders.detail.customer')}>
                  <DetailRow icon={<Package className="w-3.5 h-3.5" />} label={t('orders.detail.customer')} value={detailOrder.customerName} />
                  <DetailRow icon={<Phone className="w-3.5 h-3.5" />} label={t('orders.detail.phone')} value={detailOrder.customerPhone} />
                  <DetailRow icon={<MapPin className="w-3.5 h-3.5" />} label={t('orders.detail.market')} value={detailOrder.market} />
                  {detailOrder.address && <DetailRow icon={<Home className="w-3.5 h-3.5" />} label="Adresse" value={detailOrder.address} />}
                  <DetailRow icon={<Clock className="w-3.5 h-3.5" />} label={t('orders.detail.date')} value={new Date(detailOrder.date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })} />
                </DetailSection>

                {/* Items */}
                <DetailSection title={t('orders.detail.items')}>
                  <ul className="space-y-3">
                    {detailOrder.items.map((it, i) => (
                      <li key={i} className="flex items-start gap-3">
                        {it.image ? (
                          <img src={it.image} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[var(--admin-hover)] flex items-center justify-center text-xl shrink-0">🛍</div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-[var(--admin-text)] text-sm leading-snug">{it.name}</p>
                          <p className="text-xs text-[var(--admin-muted)] mt-0.5">Qté · {it.qty}</p>
                          {(it.offer || it.color || it.size) && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {it.offer && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF9800]/15 text-[#FF9800]">
                                  🛒 {it.offer}
                                </span>
                              )}
                              {it.color && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--admin-hover)] text-[var(--admin-text)]">
                                  🎨 {it.color}
                                </span>
                              )}
                              {it.size && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--admin-hover)] text-[var(--admin-text)]">
                                  📐 {it.size}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </DetailSection>

                {/* Payment + Total */}
                <DetailSection title={t('orders.detail.payment')}>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-hover)]">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('orders.detail.total')}</span>
                    <span className="text-xl font-extrabold text-[var(--admin-text)] tabular-nums">
                      {detailOrder.total.toLocaleString('fr-FR')} <span className="text-sm text-[var(--admin-muted)]">FCFA</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 px-1 mt-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-xs font-bold text-amber-600">{t('orders.cod')}</span>
                  </div>
                </DetailSection>

                {/* Carrier (COD Network) forwarding */}
                <DetailSection title="Transporteur · COD Network">
                  <div className="p-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-hover)] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Statut d'envoi</span>
                      <ShippingBadge status={detailOrder.shippingStatus} />
                    </div>
                    {detailOrder.shippingRef && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Référence</span>
                        <span className="text-xs font-bold text-[var(--admin-text)] truncate">{detailOrder.shippingRef}</span>
                      </div>
                    )}
                    {detailOrder.shippingStatus === 'failed' && detailOrder.shippingError && (
                      <p className="text-[11px] text-red-600 font-medium leading-snug break-words">{detailOrder.shippingError}</p>
                    )}
                    <button
                      onClick={() => forwardOrder(detailOrder.id)}
                      disabled={forwarding === detailOrder.id}
                      className="w-full mt-1 inline-flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-extrabold bg-[#FF9800]/10 text-[#FF9800] hover:bg-[#FF9800]/20 disabled:opacity-60 transition"
                    >
                      {forwarding === detailOrder.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      {detailOrder.shippingStatus === 'sent' ? 'Renvoyer au transporteur' : 'Envoyer au transporteur'}
                    </button>
                  </div>
                </DetailSection>

                {/* Quick status pipeline */}
                <DetailSection title="Pipeline livraison">
                  <div className="relative pl-6">
                    <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-[var(--admin-border)]" />
                    {(['pending', 'confirmed', 'prepared', 'shipped', 'delivered', 'done'] as OrderStatus[]).map((s) => {
                      const meta = ORDER_STATUSES.find((x) => x.code === s)!;
                      const statuses = ['pending', 'confirmed', 'prepared', 'shipped', 'delivered', 'done'];
                      const currentIdx = statuses.indexOf(detailOrder.status);
                      const stepIdx = statuses.indexOf(s);
                      const done = stepIdx <= currentIdx;
                      return (
                        <button
                          key={s}
                          onClick={() => updateSingleStatus(detailOrder.id, s)}
                          className="flex items-center gap-3 w-full text-left group mb-3 last:mb-0"
                        >
                          <div
                            className={[
                              'relative z-10 w-5 h-5 rounded-full border-2 flex items-center justify-center -ml-6 shrink-0 transition-all',
                              done ? 'border-[#FF9800] bg-[#FF9800]' : 'border-[var(--admin-border)] bg-[var(--admin-surface)] group-hover:border-[#FF9800]/50',
                            ].join(' ')}
                          >
                            {done && <Check className="w-3 h-3 text-white" />}
                          </div>
                          <span
                            className={[
                              'text-xs font-bold transition-colors',
                              done ? 'text-[var(--admin-text)]' : 'text-[var(--admin-muted)] group-hover:text-[var(--admin-text)]',
                              detailOrder.status === s ? 'text-[#FF9800] font-extrabold' : '',
                            ].join(' ')}
                          >
                            {meta.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </DetailSection>
              </div>

              {/* Footer */}
              <div className="p-5 border-t border-[var(--admin-border)] flex gap-3">
                <a
                  href={`tel:${detailOrder.customerPhone}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 transition"
                >
                  <Phone className="w-4 h-4" /> Appeler
                </a>
                <button
                  onClick={() => updateSingleStatus(detailOrder.id, 'confirmed')}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] transition"
                >
                  <Check className="w-4 h-4" /> Confirmer
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)] mb-3">{title}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function DetailRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-[var(--admin-muted)] shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{label}</p>
        <p className="text-sm font-bold text-[var(--admin-text)] truncate">{value}</p>
      </div>
    </div>
  );
}

function ShippingBadge({ status }: { status?: string }) {
  const map: Record<string, { label: string; color: string }> = {
    sent: { label: 'Envoyée', color: '#10B981' },
    failed: { label: 'Échec', color: '#EF4444' },
    queued: { label: 'En cours', color: '#F59E0B' },
  };
  const m = status ? map[status] : undefined;
  const label = m?.label ?? 'Non envoyée';
  const color = m?.color ?? '#9CA3AF';
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
      style={{ color, backgroundColor: color + '20' }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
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

function UpdateStatusMenu({ onPick, label }: { onPick: (s: OrderStatus) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FF9800] text-white hover:bg-[#E68A00] active:scale-95 transition"
      >
        {label ?? 'Mettre à jour'} <ChevronDown className="w-3.5 h-3.5" />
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
