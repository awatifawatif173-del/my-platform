import { useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, ChevronDown, Clock, Maximize2, Minimize2, Monitor, Package, Smartphone, Tablet, X } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Sparkline } from '../components/ui/Sparkline';
import { useLocale } from '../contexts/LocaleContext';
import { fetchEnabledMarkets } from '../data/markets';
import { fetchProducts, fetchOrders } from '../data/db';
import type { AdminProduct, AdminOrder } from '../data/mock';
import { presetRange, type DatePreset } from '../components/FilterBar';
import { fetchConversionStats, fetchDeviceBreakdown, type ConversionStats, type DeviceBreakdown } from '../../lib/views';
import { countryFromMarket } from '../../lib/flags';

type ZoomLevel = 'day' | 'hour' | 'minute' | 'month' | 'year';
const DATE_OPTIONS = ["Aujourd'hui", 'Hier', 'Ce mois', 'Le mois dernier', 'Cette année'];
const DATE_TO_PRESET: Record<string, DatePreset> = {
  "Aujourd'hui": 'today', 'Hier': 'yesterday', 'Ce mois': 'month', 'Le mois dernier': 'lastMonth', 'Cette année': 'year',
};

/** Base product name without the " — variant · offer" suffix added at checkout. */
function baseItemName(name: string): string {
  return name.split(' — ')[0].trim();
}

/** Count orders into time buckets matching the chart's granularity. */
function buildTrend(orders: AdminOrder[], zoom: ZoomLevel): number[] {
  const now = new Date();
  if (zoom === 'year') {
    const arr = Array.from({ length: 12 }, () => 0);
    for (const o of orders) { const d = new Date(o.date); if (d.getFullYear() === now.getFullYear()) arr[d.getMonth()]++; }
    return arr;
  }
  if (zoom === 'hour') {
    const arr = Array.from({ length: 24 }, () => 0);
    for (const o of orders) arr[new Date(o.date).getHours()]++;
    return arr;
  }
  if (zoom === 'minute') {
    const arr = Array.from({ length: 60 }, () => 0);
    for (const o of orders) arr[new Date(o.date).getMinutes()]++;
    return arr;
  }
  if (zoom === 'month') {
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const arr = Array.from({ length: days }, () => 0);
    for (const o of orders) { const d = new Date(o.date); if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) arr[d.getDate() - 1]++; }
    return arr;
  }
  // day → last 30 days
  const arr = Array.from({ length: 30 }, () => 0);
  for (const o of orders) {
    const daysAgo = Math.floor((now.getTime() - new Date(o.date).getTime()) / 86400000);
    if (daysAgo >= 0 && daysAgo < 30) arr[29 - daysAgo]++;
  }
  return arr;
}

interface MarketOption { code: string; name: string; flag: string }
interface ProductOption { id: string; name: string; image: string }

export function StatisticsPage() {
  const { t } = useLocale();
  const [date, setDate] = useState("Ce mois");
  const [marketsList, setMarketsList] = useState<MarketOption[]>([]);
  const [productsList, setProductsList] = useState<ProductOption[]>([]);
  const [market, setMarket] = useState<string>('all');
  const [product, setProduct] = useState<string>('all');
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>('day');
  const [chartExpanded, setChartExpanded] = useState(false);

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [conv, setConv] = useState<ConversionStats>({ viewers: 0, conversions: 0, rate: 0 });
  const [devices, setDevices] = useState<DeviceBreakdown>({ mobile: 0, desktop: 0, tablet: 0, total: 0 });

  useEffect(() => {
    Promise.all([fetchEnabledMarkets(), fetchProducts(), fetchOrders()])
      .then(([mkts, prods, ords]) => {
        setMarketsList(mkts.map((m) => ({ code: m.country_code, name: m.country_name, flag: m.flag_emoji })));
        setProductsList((prods as AdminProduct[]).map((p) => ({ id: p.id, name: p.name, image: p.image })));
        setOrders(ords);
      })
      .catch((e) => console.error('[StatisticsPage]', e));
  }, []);

  const preset: DatePreset = DATE_TO_PRESET[date] ?? 'month';
  const since = presetRange(preset)?.start;
  const selectedMarket = marketsList.find((m) => m.code === market);
  const selectedProduct = productsList.find((p) => p.id === product);

  // Conversion + device stats from product_views, scoped to period + product.
  useEffect(() => {
    const scope = { since, productId: product !== 'all' ? product : undefined };
    void fetchConversionStats(scope).then(setConv);
    void fetchDeviceBreakdown(scope).then(setDevices);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, product]);

  // Orders filtered by period + market + product (matched by item name).
  const filteredOrders = useMemo(() => {
    const r = presetRange(preset);
    const prodName = selectedProduct?.name;
    return orders.filter((o) => {
      const d = new Date(o.date).getTime();
      if (r && (d < r.start.getTime() || d >= r.end.getTime())) return false;
      if (market !== 'all' && countryFromMarket(o.market) !== market) return false;
      if (prodName && !o.items.some((it) => baseItemName(it.name) === prodName)) return false;
      return true;
    });
  }, [orders, preset, market, selectedProduct]);

  const metrics = useMemo(() => ({
    views: conv.viewers,
    orders: filteredOrders.length,
    sales: filteredOrders.reduce((s, o) => s + o.total, 0).toLocaleString('fr-FR'),
    conv: conv.rate > 0 ? conv.rate.toFixed(2) + '%' : '0%',
  }), [filteredOrders, conv]);

  const ZOOM_LABELS: Record<ZoomLevel, string> = { day: 'Jours', hour: 'Heures', minute: 'Minutes', month: 'Mois', year: 'Années' };
  const ZOOM_KEYS: ZoomLevel[] = ['day', 'hour', 'minute', 'month', 'year'];

  const chartData = useMemo(() => buildTrend(filteredOrders, zoomLevel), [filteredOrders, zoomLevel]);

  const topProducts = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of filteredOrders) {
      const names = new Set(o.items.map((it) => baseItemName(it.name)).filter(Boolean));
      for (const n of names) map.set(n, (map.get(n) ?? 0) + 1);
    }
    const arr = [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
    const max = arr[0]?.count ?? 1;
    return arr.map((x) => ({ ...x, pct: Math.round((x.count / max) * 100) }));
  }, [filteredOrders]);

  const hourly = useMemo(() => {
    const arr = Array.from({ length: 24 }, () => 0);
    for (const o of filteredOrders) arr[new Date(o.date).getHours()]++;
    return arr;
  }, [filteredOrders]);
  const hourlyMax = Math.max(1, ...hourly);
  const spark = chartData.slice(-14);

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <Card padded={false}>
        <div className="p-4 flex flex-wrap items-center gap-2">
          <MarketDropdown
            markets={marketsList}
            value={market}
            onChange={setMarket}
          />
          <ProductDropdown
            products={productsList}
            value={product}
            onChange={setProduct}
          />
          <DateDropdown value={date} onChange={setDate} options={DATE_OPTIONS} />

          {/* Granularity selector */}
          <div className="ml-auto flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--admin-hover)] border border-[var(--admin-border)]">
            {ZOOM_KEYS.map((z) => (
              <button
                key={z}
                onClick={() => setZoomLevel(z)}
                className={[
                  'px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors',
                  zoomLevel === z
                    ? 'bg-[#FF9800] text-white shadow-sm'
                    : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)]',
                ].join(' ')}
              >
                {ZOOM_LABELS[z]}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Top metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Vues totales', value: metrics.views.toLocaleString('fr-FR'), accent: '#6366F1' },
          { label: 'Commandes', value: metrics.orders.toLocaleString('fr-FR'), accent: '#10B981' },
          { label: 'Ventes', value: `${metrics.sales} FCFA`, accent: '#FF9800' },
          { label: 'Conversion', value: metrics.conv, accent: '#F59E0B' },
        ].map((m) => (
          <Card key={m.label}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{m.label}</p>
            <p className="text-2xl font-extrabold text-[var(--admin-text)] mt-1 tracking-tight tabular-nums">{m.value}</p>
            <Sparkline
              data={spark.length > 1 ? spark : [0, 0]}
              color={m.accent}
              width={200}
              height={36}
            />
          </Card>
        ))}
      </div>

      {/* Zoomable trend chart */}
      <Card padded={false}>
        <div className="flex items-center justify-between p-5 border-b border-[var(--admin-border)]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Tendance</p>
            <h3 className="font-extrabold text-[var(--admin-text)] text-base">
              Commandes par {ZOOM_LABELS[zoomLevel].toLowerCase().slice(0, -1)} · {date}
              {selectedMarket ? ` · ${selectedMarket.flag} ${selectedMarket.name}` : ''}
              {selectedProduct ? ` · ${selectedProduct.name}` : ''}
            </h3>
          </div>
          <button
            onClick={() => setChartExpanded(true)}
            className="p-2 rounded-xl text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition"
            aria-label="Plein écran"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">
          <TrendChart data={chartData} zoomLevel={zoomLevel} />
        </div>
      </Card>

      {/* Chart fullscreen modal */}
      <AnimatePresence>
        {chartExpanded && (
          <motion.div
            key="chart-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setChartExpanded(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full max-w-5xl rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 border-b border-[var(--admin-border)]">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Tendance</p>
                  <h3 className="font-extrabold text-[var(--admin-text)] text-lg">
                    Commandes par {ZOOM_LABELS[zoomLevel].toLowerCase().slice(0, -1)} · {date}
                  </h3>
                </div>
                <button
                  onClick={() => setChartExpanded(false)}
                  className="p-2 rounded-xl text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition"
                >
                  <Minimize2 className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <TrendChart data={chartData} zoomLevel={zoomLevel} large />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Traffic + Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Produits</p>
          <h3 className="font-extrabold text-[var(--admin-text)] text-base">Top produits (commandes)</h3>
          {topProducts.length === 0 ? (
            <p className="mt-4 py-6 text-center text-xs text-[var(--admin-muted)] font-medium">Aucune commande sur cette période.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {topProducts.map((row, i) => {
                const color = ['#FF9800', '#10B981', '#6366F1', '#EC4899', '#06B6D4'][i % 5];
                return (
                  <li key={row.name}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-bold text-[var(--admin-text)] truncate max-w-[70%]">{row.name}</span>
                      <span className="font-bold text-[var(--admin-muted)] tabular-nums">{row.count} cmd</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--admin-hover)] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${row.pct}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: color }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Appareils</p>
          <h3 className="font-extrabold text-[var(--admin-text)] text-base">Devices analytics (visiteurs)</h3>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <DeviceTile icon={<Smartphone className="w-5 h-5" />} label="Mobile" pct={devices.total ? Math.round((devices.mobile / devices.total) * 100) : 0} count={devices.mobile.toString()} />
            <DeviceTile icon={<Monitor className="w-5 h-5" />} label="Desktop" pct={devices.total ? Math.round((devices.desktop / devices.total) * 100) : 0} count={devices.desktop.toString()} />
            <DeviceTile icon={<Tablet className="w-5 h-5" />} label="Tablet" pct={devices.total ? Math.round((devices.tablet / devices.total) * 100) : 0} count={devices.tablet.toString()} />
          </div>
        </Card>
      </div>

      {/* Hourly heatmap */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-[#FF9800]" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Analyse horaire</p>
            <h3 className="font-extrabold text-[var(--admin-text)] text-base">Quand vos clients commandent</h3>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-1">
          {hourly.map((value, h) => (
            <div key={h} className="flex flex-col items-center gap-1">
              <div className="w-full h-20 bg-[var(--admin-hover)] rounded-md flex items-end overflow-hidden" title={`${value} commande(s) à ${h}h`}>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.round((value / hourlyMax) * 100)}%` }}
                  transition={{ duration: 0.6, delay: h * 0.02, ease: 'easeOut' }}
                  className="w-full rounded-md bg-gradient-to-t from-[#FF9800] to-[#FFB74D]"
                />
              </div>
              <span className="text-[9px] font-bold text-[var(--admin-muted)] tabular-nums">{h}h</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ── Custom Dropdowns ─────────────────────────────────────────── */

function MarketDropdown({ markets, value, onChange }: { markets: MarketOption[]; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = markets.find((m) => m.code === value);

  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:border-[#FF9800]/40 transition"
      >
        <span className="text-base leading-none">{selected ? selected.flag : '🌍'}</span>
        <span className="max-w-[100px] truncate">{selected ? selected.name : 'Tous les marchés'}</span>
        <ChevronDown className={['w-3.5 h-3.5 text-[var(--admin-muted)] transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-1 left-0 z-40 min-w-[220px] rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden"
          >
            <div className="max-h-64 overflow-y-auto py-1.5">
              <button
                onClick={() => { onChange('all'); setOpen(false); }}
                className={['w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold transition-colors', value === 'all' ? 'bg-[#FF9800]/10 text-[#FF9800]' : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]'].join(' ')}
              >
                <span className="text-base leading-none">🌍</span>
                <span>Tous les marchés</span>
                {value === 'all' && <span className="ml-auto">✓</span>}
              </button>
              {markets.map((m) => (
                <button
                  key={m.code}
                  onClick={() => { onChange(m.code); setOpen(false); }}
                  className={['w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold transition-colors', value === m.code ? 'bg-[#FF9800]/10 text-[#FF9800]' : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]'].join(' ')}
                >
                  <span className="text-base leading-none w-6 text-center">{m.flag}</span>
                  <span className="flex-1 text-left">{m.name}</span>
                  {value === m.code && <span className="ml-auto text-[10px]">✓</span>}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProductDropdown({ products, value, onChange }: { products: ProductOption[]; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selected = products.find((p) => p.id === value);

  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  const filtered = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:border-[#FF9800]/40 transition"
      >
        {selected?.image ? (
          <img src={selected.image} alt="" className="w-5 h-5 rounded object-cover" />
        ) : (
          <Package className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
        )}
        <span className="max-w-[100px] truncate">{selected ? selected.name : 'Tous les produits'}</span>
        <ChevronDown className={['w-3.5 h-3.5 text-[var(--admin-muted)] transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-1 left-0 z-40 w-64 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden"
          >
            <div className="p-2 border-b border-[var(--admin-border)]">
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Rechercher…"
                className="w-full h-8 px-3 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="max-h-56 overflow-y-auto py-1.5">
              <button
                onClick={() => { onChange('all'); setOpen(false); }}
                className={['w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold transition-colors', value === 'all' ? 'bg-[#FF9800]/10 text-[#FF9800]' : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]'].join(' ')}
              >
                <Package className="w-4 h-4 shrink-0" />
                <span>Tous les produits</span>
                {value === 'all' && <span className="ml-auto text-[10px]">✓</span>}
              </button>
              {filtered.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { onChange(p.id); setOpen(false); }}
                  className={['w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold transition-colors', value === p.id ? 'bg-[#FF9800]/10 text-[#FF9800]' : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]'].join(' ')}
                >
                  <img src={p.image || ''} alt="" className="w-7 h-7 rounded-lg object-cover shrink-0 bg-[var(--admin-hover)]" />
                  <span className="flex-1 text-left truncate">{p.name}</span>
                  {value === p.id && <span className="ml-auto text-[10px]">✓</span>}
                </button>
              ))}
              {filtered.length === 0 && <p className="text-xs text-center py-4 text-[var(--admin-muted)]">Aucun produit</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DateDropdown({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:border-[#FF9800]/40 transition"
      >
        <Calendar className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
        <span>{value}</span>
        <ChevronDown className={['w-3.5 h-3.5 text-[var(--admin-muted)] transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-1 left-0 z-40 w-48 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden"
          >
            <div className="py-1.5">
              {options.map((o) => (
                <button
                  key={o}
                  onClick={() => { onChange(o); setOpen(false); }}
                  className={['w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold transition-colors', value === o ? 'bg-[#FF9800]/10 text-[#FF9800]' : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]'].join(' ')}
                >
                  <Calendar className="w-3.5 h-3.5 opacity-60" />
                  {o}
                  {value === o && <span className="ml-auto text-[10px]">✓</span>}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Chart ───────────────────────────────────────────────────── */

function TrendChart({ data, zoomLevel, large = false }: { data: number[]; zoomLevel: ZoomLevel; large?: boolean }) {
  const W = 800;
  const H = large ? 280 : 180;
  const pad = { x: 30, y: 16 };
  const min = Math.min(...data);
  const max = Math.max(...data) || 1;
  const range = max - min || 1;
  const stepX = (W - pad.x * 2) / Math.max(data.length - 1, 1);

  const pts = data.map((v, i) => ({
    x: pad.x + i * stepX,
    y: H - pad.y - ((v - min) / range) * (H - pad.y * 2),
  }));

  const line = pts.map((p, i) => {
    if (i === 0) return `M${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    const prev = pts[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `C${cx.toFixed(1)},${prev.y.toFixed(1)} ${cx.toFixed(1)},${p.y.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');
  const area = `${line} L${(W - pad.x).toFixed(1)},${H - pad.y} L${pad.x},${H - pad.y} Z`;

  const labelStep = { day: 5, month: 5, hour: 4, minute: 10, year: 1 }[zoomLevel];
  const labelFn = (i: number) => {
    if (zoomLevel === 'hour') return `${i}h`;
    if (zoomLevel === 'minute') return `${i}m`;
    if (zoomLevel === 'month' || zoomLevel === 'day') return `J${i + 1}`;
    return ['Jan','Fév','Mar','Avr','Mai','Jui','Jul','Aoû','Sep','Oct','Nov','Déc'][i] ?? '';
  };

  return (
    <div className="w-full overflow-hidden" dir="ltr" style={{ direction: 'ltr' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" preserveAspectRatio="none">
        <defs>
          <linearGradient id="stat-area-g" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#FF9800" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FF9800" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((p) => (
          <line key={p} x1={pad.x} x2={W - pad.x} y1={pad.y + (H - pad.y * 2) * p} y2={pad.y + (H - pad.y * 2) * p}
            stroke="currentColor" strokeOpacity="0.07" strokeDasharray="3 5" className="text-[var(--admin-muted)]" />
        ))}
        <path d={area} fill="url(#stat-area-g)" />
        <path d={line} fill="none" stroke="#FF9800" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {data.filter((_, i) => i % labelStep === 0).map((_, idx) => {
          const i = idx * labelStep;
          const x = pad.x + i * stepX;
          return <text key={i} x={x} y={H - 2} textAnchor="middle" fontSize="9" fill="currentColor" className="text-[var(--admin-muted)]" fillOpacity="0.5">{labelFn(i)}</text>;
        })}
        {pts.length > 0 && <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="5" fill="#FF9800" stroke="white" strokeWidth="2" />}
      </svg>
    </div>
  );
}

function DeviceTile({ icon, label, pct, count }: { icon: ReactNode; label: string; pct: number; count: string }) {
  return (
    <div className="rounded-xl bg-[var(--admin-hover)] p-3 text-center">
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FF9800]/15 text-[#FF9800] mb-2">{icon}</span>
      <p className="text-xs font-bold text-[var(--admin-text)]">{label}</p>
      <p className="text-lg font-extrabold text-[var(--admin-text)] mt-0.5 tabular-nums">{pct}%</p>
      <p className="text-[10px] font-medium text-[var(--admin-muted)]">{count} visiteurs</p>
    </div>
  );
}
