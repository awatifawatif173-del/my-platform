import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Trash2, ChevronDown, ChevronLeft, ChevronRight, Search, ShoppingCart, X, Phone, MapPin, Package, Clock, Check, Loader2, Filter } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ORDER_STATUSES, OrderStatus, AdminOrder } from '../data/mock';
import {
  fetchOrdersPage, fetchOrderStatusCounts, fetchProducts,
  updateOrderStatusDB, subscribeToOrders, deleteOrderDB, deleteOrdersDB,
} from '../data/db';
import { useLocale } from '../contexts/LocaleContext';
import { SELLER_ACCOUNTS } from '../contexts/AuthContext';
import { flagEmoji, countryFromMarket, COUNTRY_NAMES_FR, filterableMarketCountries, marketsForCountry } from '../../lib/flags';
import { ExportButton } from '../components/ExportButton';
import type { ExportColumn } from '../lib/export';
import { FilterSelect, presetRange, DATE_PRESET_OPTIONS, type DatePreset, type FilterOption } from '../components/FilterBar';
import { CARRIERS } from '../../lib/carriers';

const PAGE_SIZE_OPTIONS = [20, 50, 100, 300];

// One export row PER ordered product (an order with two products → two lines),
// in the exact carrier-sheet layout the merchant asked for.
interface OrderExportLine {
  orderId: string;
  date: string;
  productId: string;   // the product SKU (carrier/COD reference)
  customerName: string;
  phone: string;
  address: string;
  city: string;
  unitPrice: number;
  quantity: number;
  store: string;
}

const ORDER_EXPORT_COLUMNS: ExportColumn<OrderExportLine>[] = [
  { header: 'ORDER ID', value: (l) => l.orderId },
  { header: 'DATE', value: (l) => l.date },
  { header: 'PRODUCT ID', value: (l) => l.productId },
  { header: 'CUSTOMER NAME', value: (l) => l.customerName },
  { header: 'PHONE NUMBER', value: (l) => l.phone },
  { header: 'ADRESSE', value: (l) => l.address },
  { header: 'CITY', value: (l) => l.city },
  { header: 'UNIT PRICE', value: (l) => l.unitPrice },
  { header: 'QUANTITY', value: (l) => l.quantity },
  { header: 'STORE', value: (l) => l.store },
];

type ProductMetaMap = Map<string, { sku: string; price: number; owner: string; seller: string }>;

/**
 * Flatten orders into one export line per product line. Orders placed before the
 * line fields were persisted (no SKU/price/store on the item) are backfilled by
 * matching the item's product name against the catalog `meta` map, so existing
 * orders export in the same complete format.
 */
function ordersToExportLines(orders: AdminOrder[], meta: ProductMetaMap): OrderExportLine[] {
  const lines: OrderExportLine[] = [];
  for (const o of orders) {
    const date = new Date(o.date).toLocaleString('fr-FR');
    const items = o.items.length > 0 ? o.items : [{ name: '', qty: 1 } as AdminOrder['items'][number]];
    for (const it of items) {
      // Item name may be "Produit — Variante"; match on the base name.
      const baseName = (it.name ?? '').split(' — ')[0].trim().toLowerCase();
      const pm = meta.get(baseName);
      lines.push({
        orderId: o.id,
        date,
        productId: it.sku || pm?.sku || '',
        customerName: o.customerName,
        phone: o.customerPhone,
        address: o.address ?? '',
        city: o.market,
        unitPrice: it.unitPrice ?? pm?.price ?? 0,
        quantity: it.qty,
        store: o.owner || pm?.owner || it.seller || '',
      });
    }
  }
  return lines;
}

export function OrdersPage() {
  const { t } = useLocale();
  // Server-paginated state: `rows` is the current page only — never all orders.
  const [rows, setRows] = useState<AdminOrder[]>([]);
  const [total, setTotal] = useState(0);            // matches the active status filter
  const [scopeTotal, setScopeTotal] = useState(0);  // date/search/product/country scope, all statuses
  const [statusCounts, setStatusCounts] = useState<Partial<Record<OrderStatus, number>>>({});
  const [page, setPage] = useState(1);
  // How many orders per page — pick a big value to see (and bulk-export) more.
  const [pageSize, setPageSize] = useState(50);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState<OrderStatus | 'all'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [productFilter, setProductFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  // Filter by fulfilling service/carrier (the apps in the hub).
  const [carrierFilter, setCarrierFilter] = useState('all');
  // "Tous les vendeurs" by default; click a name to narrow.
  const [ownerFilter, setOwnerFilter] = useState('all');
  // Default scope is TODAY so the first paint is a tiny, instant query.
  const [datePreset, setDatePreset] = useState<DatePreset>('today');
  // Custom date range (used when datePreset === 'custom'). ISO yyyy-mm-dd.
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [productOptions, setProductOptions] = useState<FilterOption[]>([]);
  // name(lowercased) → catalog meta, used to backfill SKU / price / store on
  // orders placed BEFORE these fields were persisted on the order item.
  const [productMeta, setProductMeta] = useState<Map<string, { sku: string; price: number; owner: string; seller: string }>>(new Map());
  const [refreshing, setRefreshing] = useState(false);
  const [detailOrder, setDetailOrder] = useState<AdminOrder | null>(null);

  const [searchParams] = useSearchParams();
  useEffect(() => { const q = searchParams.get('q'); if (q != null) setQuery(q); }, [searchParams]);

  // Debounce the free-text search so we hit the DB at most ~3×/sec, and reset
  // to page 1 whenever the term changes.
  useEffect(() => {
    const id = setTimeout(() => { setDebouncedQuery(query.trim()); setPage(1); }, 350);
    return () => clearTimeout(id);
  }, [query]);

  // Product filter options come from the product catalog (not from scanning all
  // orders, which we no longer load). Country options come from the static map.
  useEffect(() => {
    void fetchProducts().then((prods) => {
      // Group products by name and collect the market(s) each name sells in, so
      // a product that exists in several markets shows them under its name.
      const byName = new Map<string, Set<string>>();
      const meta = new Map<string, { sku: string; price: number; owner: string; seller: string }>();
      for (const p of prods) {
        if (!p.name) continue;
        const set = byName.get(p.name) ?? new Set<string>();
        if (p.country) set.add(p.country);
        byName.set(p.name, set);
        const key = p.name.trim().toLowerCase();
        if (!meta.has(key)) meta.set(key, { sku: p.sku ?? '', price: p.price ?? 0, owner: p.owner ?? '', seller: p.seller ?? '' });
      }
      setProductMeta(meta);
      const opts: FilterOption[] = [...byName.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([name, ccs]) => ({
          value: name,
          label: name,
          sublabel: [...ccs].map((cc) => `${flagEmoji(cc)} ${COUNTRY_NAMES_FR[cc] ?? cc}`).join(' · ') || undefined,
        }));
      setProductOptions(opts);
    });
  }, []);

  const countryOptions: FilterOption[] = useMemo(
    () => filterableMarketCountries()
      .sort((a, b) => (COUNTRY_NAMES_FR[a] ?? a).localeCompare(COUNTRY_NAMES_FR[b] ?? b))
      .map((cc) => ({ value: cc, label: COUNTRY_NAMES_FR[cc] ?? cc, emoji: flagEmoji(cc) })),
    [],
  );

  // Service/carrier options come straight from the carrier registry (the apps
  // shown in the hub), so the filter matches what the merchant configured.
  const carrierOptions: FilterOption[] = useMemo(
    () => CARRIERS.map((c) => ({ value: c.slug, label: c.name, emoji: c.icon })),
    [],
  );

  // The shared server-side filter scope (everything except the status pill).
  const baseParams = useMemo(() => {
    let start: Date | undefined;
    let end: Date | undefined;
    if (datePreset === 'custom') {
      start = customFrom ? new Date(customFrom) : undefined;
      // Make the end date inclusive of the whole chosen day.
      end = customTo ? new Date(new Date(customTo).getTime() + 86_400_000) : undefined;
    } else {
      const range = presetRange(datePreset);
      start = range?.start;
      end = range?.end;
    }
    return {
      start,
      end,
      search: debouncedQuery || undefined,
      product: productFilter !== 'all' ? productFilter : undefined,
      markets: countryFilter !== 'all' ? marketsForCountry(countryFilter) : undefined,
      owner: ownerFilter !== 'all' ? ownerFilter : undefined,
      carrier: carrierFilter !== 'all' ? carrierFilter : undefined,
    };
  }, [datePreset, customFrom, customTo, debouncedQuery, productFilter, countryFilter, ownerFilter, carrierFilter]);

  // One page of rows + the per-status counts for the current scope, server-side.
  // `loading` gates only the first paint; later fetches show the lighter
  // `refreshing` indicator so the table never flips back to a full spinner.
  const reload = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setRefreshing(true);
    const [pageRes, countsRes] = await Promise.all([
      fetchOrdersPage({ ...baseParams, status: activeStatus, page, pageSize }),
      fetchOrderStatusCounts(baseParams),
    ]);
    setRows(pageRes.rows);
    setTotal(pageRes.total);
    setStatusCounts(countsRes.counts);
    setScopeTotal(countsRes.total);
    setLoading(false);
    if (!opts?.silent) setRefreshing(false);
  }, [baseParams, activeStatus, page, pageSize]);

  useEffect(() => { void reload(); }, [reload]);

  // The Owner filter chip drives owner narrowing now (via baseParams), so we
  // no longer need to refetch when the logged-in user changes. The effect
  // above on `reload` (which depends on baseParams.owner) covers it.

  // Keep the latest `reload` in a ref so the realtime subscription below can be
  // set up ONCE (no channel churn as filters/pagination change).
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  // Realtime: a new order refetches the current view; same-tab status edits
  // patch the row in place. Order CAPTURE is untouched — this is read-only.
  useEffect(() => {
    const unsub = subscribeToOrders(() => { void reloadRef.current({ silent: true }); });
    const handler = (e: Event) => {
      const updated = (e as CustomEvent<AdminOrder>).detail;
      setRows((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    };
    window.addEventListener('cauri:order-updated', handler);
    return () => { unsub(); window.removeEventListener('cauri:order-updated', handler); };
  }, []);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const counts = statusCounts;

  // Filter-change handlers all reset pagination to page 1.
  function changeStatus(s: OrderStatus | 'all') { setActiveStatus(s); setPage(1); }
  function changeProduct(v: string) { setProductFilter(v); setPage(1); }
  function changeCountry(v: string) { setCountryFilter(v); setPage(1); }
  function changeDate(v: DatePreset) { setDatePreset(v); setPage(1); }
  function changeOwner(v: string) { setOwnerFilter(v); setPage(1); }
  function changeCarrier(v: string) { setCarrierFilter(v); setPage(1); }

  const activeFilterCount =
    (activeStatus !== 'all' ? 1 : 0) + (productFilter !== 'all' ? 1 : 0) +
    (countryFilter !== 'all' ? 1 : 0) + (datePreset !== 'all' ? 1 : 0) +
    (ownerFilter !== 'all' ? 1 : 0) + (carrierFilter !== 'all' ? 1 : 0);
  function clearFilters() {
    setActiveStatus('all'); setProductFilter('all'); setCountryFilter('all'); setDatePreset('all'); setQuery('');
    setDebouncedQuery(''); setOwnerFilter('all'); setCarrierFilter('all'); setCustomFrom(''); setCustomTo(''); setPage(1);
  }

  const allSelected = rows.length > 0 && rows.every((o) => selected.has(o.id));

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(rows.map((o) => o.id)));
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
    setRows((arr) => arr.filter((o) => !selected.has(o.id)));
    setSelected(new Set());
    void deleteOrdersDB(ids).then(() => reload({ silent: true }));
  }
  function deleteSingleOrder(id: string) {
    if (!confirm('Supprimer cette commande définitivement ?')) return;
    setRows((arr) => arr.filter((o) => o.id !== id));
    if (detailOrder?.id === id) setDetailOrder(null);
    void deleteOrderDB(id).then(() => reload({ silent: true }));
  }
  function bulkUpdate(status: OrderStatus) {
    const ids: string[] = Array.from(selected);
    setRows((arr) => arr.map((o) => (selected.has(o.id) ? { ...o, status } : o)));
    setSelected(new Set());
    Promise.all(ids.map((id) => updateOrderStatusDB(id, status))).then(() => reload({ silent: true }));
  }
  function updateSingleStatus(id: string, status: OrderStatus) {
    setRows((arr) => arr.map((o) => (o.id === id ? { ...o, status } : o)));
    if (detailOrder?.id === id) setDetailOrder((o) => o ? { ...o, status } : o);
    void updateOrderStatusDB(id, status).then(() => reload({ silent: true }));
  }
  function refresh() {
    void reload();
  }

  /**
   * Rows to export:
   *   - if some are selected → ONLY those selected orders. They're already
   *     loaded in `rows` (you can only tick a row that's on screen), so we
   *     filter in memory — instant, and a giant server re-fetch can never make
   *     the export come back empty. Only if the selection spans pages we don't
   *     hold do we fall back to fetching the full matching set.
   *   - otherwise → the FULL set matching the current filters (all pages).
   * Never the whole table blindly.
   */
  const resolveExportRows = useCallback(async () => {
    if (selected.size > 0) {
      const fromLoaded = rows.filter((o) => selected.has(o.id));
      if (fromLoaded.length === selected.size) return ordersToExportLines(fromLoaded, productMeta);
      const all = await fetchOrdersPage({ ...baseParams, status: activeStatus, page: 1, pageSize: 100_000 }).then((r) => r.rows);
      const picked = all.filter((o) => selected.has(o.id));
      // Last-resort: never return empty when the user clearly selected rows.
      return ordersToExportLines(picked.length > 0 ? picked : fromLoaded, productMeta);
    }
    const all = await fetchOrdersPage({ ...baseParams, status: activeStatus, page: 1, pageSize: 100_000 }).then((r) => r.rows);
    return ordersToExportLines(all, productMeta);
  }, [rows, baseParams, activeStatus, selected, productMeta]);

  // Lines for the current view — drives the export button's enabled state and
  // the row-count shown in its menu.
  const exportPreviewLines = useMemo(
    () => ordersToExportLines(selected.size > 0 ? rows.filter((o) => selected.has(o.id)) : rows, productMeta),
    [rows, selected, productMeta],
  );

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
                {scopeTotal} {t('orders.count')}
              </h2>
              <p className="text-xs text-[var(--admin-muted)] font-medium">{t('orders.subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ExportButton
              rows={exportPreviewLines}
              resolveRows={resolveExportRows}
              totalRows={selected.size > 0 ? exportPreviewLines.length : total}
              columns={ORDER_EXPORT_COLUMNS}
              filename="commandes"
              title="Commandes"
            />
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
          <PillButton active={activeStatus === 'all'} onClick={() => changeStatus('all')} count={scopeTotal} color="#FF9800" label={t('orders.all')} />
          {ORDER_STATUSES.map((s) => (
            <PillButton
              key={s.code}
              active={activeStatus === s.code}
              onClick={() => changeStatus(s.code)}
              count={counts[s.code] ?? 0}
              color={s.color}
              label={s.label}
            />
          ))}
        </div>

        {/* Detailed filters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--admin-muted)] mr-1">
            <Filter className="w-3.5 h-3.5" /> Filtres
          </span>
          <FilterSelect
            icon={<Package className="w-3.5 h-3.5 text-[var(--admin-muted)]" />}
            value={productFilter} onChange={changeProduct} options={productOptions}
            allLabel="Tous les produits" searchable width="w-64"
          />
          <FilterSelect
            icon={<MapPin className="w-3.5 h-3.5 text-[var(--admin-muted)]" />}
            value={countryFilter} onChange={changeCountry} options={countryOptions}
            allLabel="Tous les marchés" searchable width="w-60"
          />
          <FilterSelect
            icon={<Clock className="w-3.5 h-3.5 text-[var(--admin-muted)]" />}
            value={datePreset === 'all' ? 'all' : datePreset} onChange={(v) => changeDate(v as DatePreset)} options={DATE_PRESET_OPTIONS}
            allLabel="Toutes les dates" width="w-48"
          />
          {datePreset === 'custom' && (
            <div className="inline-flex items-center gap-1.5 h-9 px-2 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)]">
              <input
                type="date" value={customFrom} max={customTo || undefined}
                onChange={(e) => { setCustomFrom(e.target.value); setPage(1); }}
                className="h-7 px-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50"
                aria-label="Date de début"
              />
              <span className="text-[var(--admin-muted)] text-xs">→</span>
              <input
                type="date" value={customTo} min={customFrom || undefined}
                onChange={(e) => { setCustomTo(e.target.value); setPage(1); }}
                className="h-7 px-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50"
                aria-label="Date de fin"
              />
            </div>
          )}
          <FilterSelect
            icon={<span className="text-sm leading-none">👤</span>}
            value={ownerFilter} onChange={changeOwner}
            options={SELLER_ACCOUNTS.map((u) => ({ value: u.username, label: u.displayName }))}
            allLabel="Tous les vendeurs" width="w-44"
          />
          <FilterSelect
            icon={<span className="text-sm leading-none">🚚</span>}
            value={carrierFilter} onChange={changeCarrier} options={carrierOptions}
            allLabel="Tous les services" searchable width="w-52"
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

          <div className={['overflow-x-auto transition-opacity', refreshing ? 'opacity-60' : ''].join(' ')}>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-[var(--admin-muted)] border-b border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <th className="px-3 py-2.5 w-10">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-[#FF9800] cursor-pointer align-middle" />
                  </th>
                  <th className="px-3 py-2.5">{t('orders.col.order')}</th>
                  <th className="px-3 py-2.5 hidden lg:table-cell">{t('orders.col.date')}</th>
                  <th className="px-3 py-2.5">{t('orders.col.status')}</th>
                  <th className="px-3 py-2.5 hidden xl:table-cell">{t('orders.col.payment')}</th>
                  <th className="px-3 py-2.5 hidden md:table-cell">{t('orders.col.items')}</th>
                  <th className="px-3 py-2.5 w-full">{t('orders.col.customer')}</th>
                  <th className="px-3 py-2.5 hidden sm:table-cell">{t('orders.col.phone')}</th>
                  <th className="px-3 py-2.5 hidden lg:table-cell">{t('orders.col.market')}</th>
                  <th className="px-3 py-2.5 text-right sticky right-0 z-20 bg-[var(--admin-surface)] shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.18)]">{t('orders.col.total')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => {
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
                      <td className="px-3 py-3 align-middle" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} className="accent-[#FF9800] cursor-pointer align-middle" />
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[var(--admin-text)] whitespace-nowrap">{o.id}</span>
                          {isNew && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 animate-pulse whitespace-nowrap">
                              NEW
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 align-middle text-[var(--admin-muted)] whitespace-nowrap text-xs hidden lg:table-cell">
                        {date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} · {date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <span
                          className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap"
                          style={{ color: status.color, backgroundColor: status.color + '20' }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: status.color }} />
                          {status.label}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-middle hidden xl:table-cell">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 whitespace-nowrap">
                          {t('orders.cod')}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-middle hidden md:table-cell">
                        <div className="flex items-center -space-x-2">
                          {o.items.slice(0, 3).map((it, i) => (
                            it.image ? (
                              <img key={i} src={it.image} alt="" className="w-8 h-8 rounded-lg object-cover border-2 border-[var(--admin-surface)]" />
                            ) : (
                              <div key={i} className="w-8 h-8 rounded-lg bg-[var(--admin-hover)] border-2 border-[var(--admin-surface)] flex items-center justify-center text-xs">🛍</div>
                            )
                          ))}
                          {o.items.length > 3 && (
                            <span className="w-8 h-8 rounded-lg bg-[var(--admin-hover)] border-2 border-[var(--admin-surface)] flex items-center justify-center text-[10px] font-bold text-[var(--admin-muted)]">
                              +{o.items.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 align-middle w-full">
                        <div className="font-bold text-[var(--admin-text)] truncate max-w-[220px]">{o.customerName}</div>
                      </td>
                      <td className="px-3 py-3 align-middle text-[var(--admin-muted)] tabular-nums whitespace-nowrap hidden sm:table-cell">{o.customerPhone}</td>
                      <td className="px-3 py-3 align-middle text-[var(--admin-muted)] hidden lg:table-cell">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <span className="text-base leading-none">{flagEmoji(countryFromMarket(o.market))}</span>
                          {o.market}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-middle text-right font-extrabold text-[var(--admin-text)] tabular-nums whitespace-nowrap sticky right-0 z-10 bg-[var(--admin-surface)] shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.18)]">
                        {o.total.toLocaleString('fr-FR')} <span className="text-[10px] text-[var(--admin-muted)]">FCFA</span>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-sm text-[var(--admin-muted)] font-medium">
                      {t('orders.noOrders')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Server-side pagination footer */}
          {total > 0 && (
            <div className="flex items-center justify-between gap-3 flex-wrap p-3 border-t border-[var(--admin-border)]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-[var(--admin-muted)] tabular-nums">
                  {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} sur {total}
                </span>
                <span className="text-[var(--admin-border)]">·</span>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--admin-muted)]">
                  Afficher
                  <select
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                    className="h-8 px-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 cursor-pointer"
                  >
                    {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                  par page
                </label>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-bold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Précédent
                </button>
                <span className="text-xs font-bold text-[var(--admin-text)] tabular-nums px-2">
                  {page} / {pageCount}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  disabled={page >= pageCount}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-bold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Suivant <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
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
