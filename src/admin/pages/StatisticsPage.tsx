import { useEffect, useState, ReactNode } from 'react';
import { Filter, Globe, Package, Calendar, Smartphone, Monitor, Tablet, Clock, ZoomIn } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Sparkline } from '../components/ui/Sparkline';
import { useLocale } from '../contexts/LocaleContext';
import { fetchEnabledMarkets } from '../data/markets';
import { fetchProducts } from '../data/db';

const DATE_OPTIONS = ["Aujourd'hui", 'Hier', 'Ce mois', 'Le mois dernier', 'Cette année'];

// Period defaults (zero state — will show 0 until orders flow in)
const PERIOD_SCALE: Record<string, { views: number; orders: number; sales: string; conv: string }> = {
  "Aujourd'hui":    { views: 0, orders: 0, sales: '0', conv: '0%' },
  'Hier':           { views: 0, orders: 0, sales: '0', conv: '0%' },
  'Ce mois':        { views: 0, orders: 0, sales: '0', conv: '0%' },
  'Le mois dernier':{ views: 0, orders: 0, sales: '0', conv: '0%' },
  'Cette année':    { views: 0, orders: 0, sales: '0', conv: '0%' },
};

type ZoomLevel = 'day' | 'hour' | 'minute';

export function StatisticsPage() {
  const { t } = useLocale();
  const [date, setDate] = useState('Ce mois');
  const [marketsList, setMarketsList] = useState<string[]>(['Tous les marchés']);
  const [productsList, setProductsList] = useState<string[]>(['Tous les produits']);
  const [market, setMarket] = useState('Tous les marchés');
  const [product, setProduct] = useState('Tous les produits');
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>('day');

  useEffect(() => {
    Promise.all([fetchEnabledMarkets(), fetchProducts()])
      .then(([mkts, prods]) => {
        setMarketsList(['Tous les marchés', ...mkts.map((m) => `${m.flag_emoji} ${m.country_name}`)]);
        setProductsList(['Tous les produits', ...prods.map((p) => p.name)]);
      })
      .catch((e) => console.error('[StatisticsPage] filter load error:', e));
  }, []);

  const metrics = PERIOD_SCALE[date] ?? PERIOD_SCALE['Ce mois'];

  // Generate chart data based on zoom level
  function getChartData(): number[] {
    if (zoomLevel === 'day') return Array.from({ length: 30 }).map((_, i) => 10 + i * 1.8 + Math.sin(i / 3) * 8 + Math.random() * 5);
    if (zoomLevel === 'hour') return Array.from({ length: 24 }).map((_, h) => Math.round(20 + Math.sin((h - 8) / 3) * 40 + Math.random() * 15));
    return Array.from({ length: 60 }).map((_, m) => Math.round(3 + Math.sin(m / 8) * 5 + Math.random() * 3));
  }
  const chartData = getChartData();

  const ZOOM_LABELS: Record<ZoomLevel, string> = { day: 'Jours', hour: 'Heures', minute: 'Minutes' };

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <Card padded={false}>
        <div className="p-4 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--admin-muted)] mr-2">
            <Filter className="w-3.5 h-3.5" /> Filtres
          </div>
          <FilterSelect icon={<Globe className="w-3.5 h-3.5" />} value={market} onChange={setMarket} options={marketsList} />
          <FilterSelect
            icon={<Package className="w-3.5 h-3.5" />}
            value={product}
            onChange={setProduct}
            options={productsList}
          />
          <FilterSelect icon={<Calendar className="w-3.5 h-3.5" />} value={date} onChange={setDate} options={DATE_OPTIONS} />
          <div className="ml-auto flex items-center gap-1 p-0.5 rounded-lg bg-[var(--admin-hover)] border border-[var(--admin-border)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)] px-2">Zoom</span>
            {(['day', 'hour', 'minute'] as ZoomLevel[]).map((z) => (
              <button
                key={z}
                onClick={() => setZoomLevel(z)}
                className={[
                  'px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors',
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

      {/* Top metrics — filtered by period */}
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
              data={Array.from({ length: 14 }).map((_, i) => 10 + i * 1.5 + Math.random() * 4)}
              color={m.accent}
              width={200}
              height={36}
            />
          </Card>
        ))}
      </div>

      {/* Zoomable trend chart */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Tendance</p>
            <h3 className="font-extrabold text-[var(--admin-text)] text-base">
              Commandes par {ZOOM_LABELS[zoomLevel].toLowerCase().slice(0, -1)}
              {' '}· {date}
              {market !== 'Tous les marchés' ? ` · ${market}` : ''}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setZoomLevel(zoomLevel === 'day' ? 'hour' : zoomLevel === 'hour' ? 'minute' : 'day')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--admin-hover)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-border)] transition">
              <ZoomIn className="w-3.5 h-3.5" /> Zoom +
            </button>
          </div>
        </div>
        <TrendChart data={chartData} zoomLevel={zoomLevel} />
      </Card>

      {/* Traffic + Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Sources de trafic</p>
          <h3 className="font-extrabold text-[var(--admin-text)] text-base">Tracking commandes</h3>
          <ul className="mt-4 space-y-3">
            {[
              { name: 'Meta (Facebook/Instagram)', pct: 48, count: Math.round(metrics.orders * 0.48), color: '#1877F2' },
              { name: 'TikTok Ads', pct: 28, count: Math.round(metrics.orders * 0.28), color: '#FE2C55' },
              { name: 'Google Ads', pct: 14, count: Math.round(metrics.orders * 0.14), color: '#4285F4' },
              { name: 'Direct & Organic', pct: 10, count: Math.round(metrics.orders * 0.1), color: '#10B981' },
            ].map((row) => (
              <li key={row.name}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-[var(--admin-text)]">{row.name}</span>
                  <span className="font-bold text-[var(--admin-muted)] tabular-nums">{row.count} · {row.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--admin-hover)] overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${row.pct}%`, backgroundColor: row.color }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Appareils</p>
          <h3 className="font-extrabold text-[var(--admin-text)] text-base">Devices analytics</h3>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <DeviceTile icon={<Smartphone className="w-5 h-5" />} label="Mobile" pct={72} count={Math.round(metrics.orders * 0.72).toString()} />
            <DeviceTile icon={<Monitor className="w-5 h-5" />} label="Desktop" pct={21} count={Math.round(metrics.orders * 0.21).toString()} />
            <DeviceTile icon={<Tablet className="w-5 h-5" />} label="Tablet" pct={7} count={Math.round(metrics.orders * 0.07).toString()} />
          </div>
        </Card>
      </div>

      {/* Hourly activity heatmap */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Analyse horaire</p>
            <h3 className="font-extrabold text-[var(--admin-text)] text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FF9800]" />
              Quand vos clients commandent
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-1 sm:gap-1.5">
          {Array.from({ length: 24 }).map((_, h) => {
            const value = Math.round(20 + Math.sin((h - 8) / 3) * 40 + Math.random() * 20);
            const max = 70;
            return (
              <div key={h} className="flex flex-col items-center gap-1">
                <div className="w-full h-24 bg-[var(--admin-hover)] rounded-md flex items-end overflow-hidden">
                  <div
                    className="w-full rounded-md bg-gradient-to-t from-[#FF9800] to-[#FFB74D] transition-all duration-300"
                    style={{ height: `${Math.min(100, (value / max) * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] font-bold text-[var(--admin-muted)] tabular-nums">{h}h</span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* Zoomable trend chart */
function TrendChart({ data, zoomLevel }: { data: number[]; zoomLevel: ZoomLevel }) {
  const W = 800;
  const H = 180;
  const pad = { x: 30, y: 16 };
  const min = Math.min(...data);
  const max = Math.max(...data) || 1;
  const range = max - min || 1;
  const stepX = (W - pad.x * 2) / (data.length - 1);

  const pts = data.map((v, i) => ({
    x: pad.x + i * stepX,
    y: H - pad.y - ((v - min) / range) * (H - pad.y * 2),
  }));

  // Bezier curve path
  const line = pts.map((p, i) => {
    if (i === 0) return `M${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    const prev = pts[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `C${cx.toFixed(1)},${prev.y.toFixed(1)} ${cx.toFixed(1)},${p.y.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');
  const area = `${line} L${(W - pad.x).toFixed(1)},${H - pad.y} L${pad.x},${H - pad.y} Z`;

  // X-axis labels
  const labelStep = zoomLevel === 'minute' ? 10 : zoomLevel === 'hour' ? 4 : 5;

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" preserveAspectRatio="none">
        <defs>
          <linearGradient id="stat-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#FF9800" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FF9800" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((p) => (
          <line key={p} x1={pad.x} x2={W - pad.x} y1={pad.y + (H - pad.y * 2) * p} y2={pad.y + (H - pad.y * 2) * p}
            stroke="currentColor" strokeOpacity="0.07" strokeDasharray="3 5" className="text-[var(--admin-muted)]" />
        ))}
        <path d={area} fill="url(#stat-area)" />
        <path d={line} fill="none" stroke="#FF9800" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* X-axis labels */}
        {data.filter((_, i) => i % labelStep === 0).map((_, idx) => {
          const i = idx * labelStep;
          const x = pad.x + i * stepX;
          const label = zoomLevel === 'day' ? `J${i + 1}` : zoomLevel === 'hour' ? `${i}h` : `${i}m`;
          return <text key={i} x={x} y={H - 2} textAnchor="middle" fontSize="9" fill="currentColor" className="text-[var(--admin-muted)]" fillOpacity="0.5">{label}</text>;
        })}
        <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="5" fill="#FF9800" stroke="white" strokeWidth="2" />
      </svg>
    </div>
  );
}

function FilterSelect({ icon, value, onChange, options }: { icon: ReactNode; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer hover:border-[#FF9800]/40 transition">
      <span className="text-[var(--admin-muted)]">{icon}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent outline-none cursor-pointer text-[var(--admin-text)]"
      >
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function DeviceTile({ icon, label, pct, count }: { icon: ReactNode; label: string; pct: number; count: string }) {
  return (
    <div className="rounded-xl bg-[var(--admin-hover)] p-3 text-center">
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FF9800]/15 text-[#FF9800] mb-2">{icon}</span>
      <p className="text-xs font-bold text-[var(--admin-text)]">{label}</p>
      <p className="text-lg font-extrabold text-[var(--admin-text)] mt-0.5 tabular-nums">{pct}%</p>
      <p className="text-[10px] font-medium text-[var(--admin-muted)]">{count} commandes</p>
    </div>
  );
}
