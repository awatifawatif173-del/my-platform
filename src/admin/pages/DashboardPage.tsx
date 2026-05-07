import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, ArrowRight, Eye, ShoppingBag, TrendingUp, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { MetricCard } from '../components/ui/MetricCard';
import { Sparkline } from '../components/ui/Sparkline';
import { WorldMap } from '../components/WorldMap';
import { KPI_DATA, ORDER_STATUSES } from '../data/mock';
import { fetchOrders, subscribeToOrders } from '../data/db';
import { useLocale } from '../contexts/LocaleContext';

type Period = 'today' | '7d' | 'month' | 'year';

// Period multiplier for demo data scaling
const PERIOD_SCALE: Record<Period, number> = { today: 0.034, '7d': 0.23, month: 1, year: 12 };

function scaleKPI(value: string, scale: number): string {
  const num = parseFloat(value.replace(/[^\d.]/g, ''));
  const scaled = Math.round(num * scale);
  if (value.includes('%')) return (num * (scale > 1 ? Math.min(scale * 0.1 + 0.9, 1.1) : scale)).toFixed(2) + '%';
  if (value.includes('FCFA')) return scaled.toLocaleString('fr-FR') + ' FCFA';
  return scaled.toLocaleString('fr-FR');
}

export function DashboardPage() {
  const { t } = useLocale();
  const [live, setLive] = useState(28);
  const [period, setPeriod] = useState<Period>('month');
  const [recentOrders, setRecentOrders] = useState<import('../data/mock').AdminOrder[]>([]);

  useEffect(() => {
    const id = setInterval(() => {
      setLive((prev) => Math.max(8, Math.min(80, prev + Math.round((Math.random() - 0.5) * 6))));
    }, 1800);
    return () => clearInterval(id);
  }, []);

  // Fetch latest orders from Supabase
  useEffect(() => {
    fetchOrders().then((data) => setRecentOrders(data.slice(0, 6)));
  }, []);

  // Realtime: prepend new orders to the recent list
  useEffect(() => {
    return subscribeToOrders((newOrder) => {
      setRecentOrders((prev) => [newOrder, ...prev].slice(0, 6));
    });
  }, []);

  const scale = PERIOD_SCALE[period];

  const PERIODS: { code: Period; label: string }[] = [
    { code: 'today', label: t('period.today') },
    { code: '7d', label: t('period.7days') },
    { code: 'month', label: t('period.month') },
    { code: 'year', label: t('period.year') },
  ];

  return (
    <div className="space-y-5">
      {/* Header + period selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--admin-text)] tracking-tight">{t('page.dashboard.title')}</h2>
          <p className="text-xs font-medium text-[var(--admin-muted)] mt-0.5">{t('page.dashboard.subtitle')}</p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          {PERIODS.map((p) => (
            <button
              key={p.code}
              onClick={() => setPeriod(p.code)}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-colors',
                period === p.code
                  ? 'bg-[#FF9800] text-white shadow-sm shadow-[#FF9800]/30'
                  : 'text-[var(--admin-text-soft)] hover:text-[var(--admin-text)]',
              ].join(' ')}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live visitors + World Map */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="relative overflow-hidden">
          <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#FF9800]/6 via-transparent to-emerald-500/4 pointer-events-none" />
          <div className="relative flex items-center gap-3 mb-4">
            <div className="relative w-10 h-10 shrink-0 rounded-xl bg-emerald-500/15 flex items-center justify-center">
              <Activity className="w-4.5 h-4.5 text-emerald-500" />
              <span className="absolute -top-0.5 -right-0.5 flex">
                <span className="absolute inline-flex h-3 w-3 rounded-full bg-emerald-500 opacity-60 animate-ping" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-[var(--admin-surface)]" />
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">{t('dashboard.live')}</p>
              <p className="font-extrabold text-[var(--admin-text)] text-sm leading-tight">{t('dashboard.liveVisitors')}</p>
            </div>
            <motion.span
              key={live}
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-4xl font-extrabold tabular-nums text-[var(--admin-text)] leading-none"
            >
              {live}
            </motion.span>
          </div>
          <WorldMap live={live} />
        </Card>
      </motion.div>

      {/* KPI grid 3×2 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        {KPI_DATA.map((k, i) => (
          <MetricCard
            key={k.label}
            {...k}
            value={scaleKPI(k.value, scale)}
            delay={i * 0.05}
          />
        ))}
      </div>

      {/* Revenue chart + Quick stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales area chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('dashboard.performance')}</p>
              <h3 className="font-extrabold text-[var(--admin-text)] text-base">{t('dashboard.revenueByDay')}</h3>
            </div>
            <Link to="/admin/statistics" className="text-xs font-bold text-[#FF9800] hover:underline inline-flex items-center gap-1">
              {t('dashboard.viewAll')} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <BigChart period={period} />
        </Card>

        {/* Quick stats */}
        <div className="space-y-3">
          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-[#FF9800]/15 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-[#FF9800]" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('dashboard.todayOrders')}</p>
                <p className="text-xl font-extrabold text-[var(--admin-text)]">{Math.round(38 * scale)}</p>
              </div>
            </div>
            <Sparkline data={[3, 5, 4, 7, 6, 8, 12, 10, 14, 16, 18, 22]} color="#FF9800" width={260} height={44} />
          </Card>
          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                <Eye className="w-4 h-4 text-indigo-500" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('dashboard.productViews')}</p>
                <p className="text-xl font-extrabold text-[var(--admin-text)]">{Math.round(4218 * scale).toLocaleString('fr-FR')}</p>
              </div>
            </div>
            <Sparkline data={[40, 52, 48, 60, 58, 72, 80, 76, 90, 98, 110, 124]} color="#6366F1" width={260} height={44} />
          </Card>
          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 flex items-center justify-center">
                <Users className="w-4 h-4 text-cyan-500" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('dashboard.newCustomers')}</p>
                <p className="text-xl font-extrabold text-[var(--admin-text)]">{Math.round(19 * scale)}</p>
              </div>
            </div>
            <Sparkline data={[1, 2, 3, 3, 4, 5, 6, 6, 7, 8, 9, 11]} color="#06B6D4" width={260} height={44} />
          </Card>
        </div>
      </div>

      {/* Recent orders */}
      <Card padded={false}>
        <div className="flex items-center justify-between p-5 border-b border-[var(--admin-border)]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('dashboard.recentActivity')}</p>
            <h3 className="font-extrabold text-[var(--admin-text)] text-base">{t('dashboard.recentOrders')}</h3>
          </div>
          <Link to="/admin/orders" className="text-xs font-bold text-[#FF9800] hover:underline inline-flex items-center gap-1">
            {t('dashboard.viewAllOrders')} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <ul className="divide-y divide-[var(--admin-border)]">
          {recentOrders.map((o) => {
            const status = ORDER_STATUSES.find((s) => s.code === o.status)!;
            const date = new Date(o.date);
            return (
              <li key={o.id} className="flex items-center gap-3 p-4 hover:bg-[var(--admin-hover)] transition-colors">
                {o.items[0]?.image ? (
                  <img src={o.items[0].image} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[var(--admin-hover)] flex items-center justify-center shrink-0 text-base">🛍</div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[var(--admin-text)] text-sm truncate">{o.customerName}</p>
                  <p className="text-xs text-[var(--admin-muted)] truncate">{o.id} · {date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                </div>
                <div className="hidden sm:flex items-center gap-2">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                    style={{ color: status.color, backgroundColor: status.color + '20' }}
                  >
                    {status.label}
                  </span>
                  {/* New order badge */}
                  {new Date(o.date).getTime() > Date.now() - 5 * 60 * 1000 && (
                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 animate-pulse">
                      NOUVEAU
                    </span>
                  )}
                </div>
                <p className="font-extrabold text-[var(--admin-text)] text-sm whitespace-nowrap tabular-nums">
                  {o.total.toLocaleString('fr-FR')} <span className="text-[10px] text-[var(--admin-muted)]">FCFA</span>
                </p>
                {/* Revenue trend icon */}
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500 hidden sm:block shrink-0" />
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

/* ── Big area chart (pure SVG, period-aware) ──────────────────── */
function BigChart({ period }: { period: Period }) {
  const baseData = [12, 18, 15, 22, 28, 24, 32, 38, 35, 42, 48, 46, 52, 60, 58, 64, 72, 68, 78, 84, 80, 88, 96, 92, 102, 110, 108, 118, 124, 130];
  const scale = PERIOD_SCALE[period];
  const data = baseData.map((v) => Math.round(v * scale));

  const W = 720;
  const H = 200;
  const pad = 24;
  const min = Math.min(...data);
  const max = Math.max(...data) || 1;
  const range = max - min || 1;
  const stepX = (W - pad * 2) / (data.length - 1);
  const pts = data.map((v, i) => {
    const x = pad + i * stepX;
    const y = H - pad - ((v - min) / range) * (H - pad * 2);
    return [x, y] as const;
  });

  // Smooth bezier path
  function bezierLine(points: readonly (readonly [number, number])[]) {
    return points.map(([x, y], i) => {
      if (i === 0) return `M${x.toFixed(1)},${y.toFixed(1)}`;
      const [px, py] = points[i - 1];
      const cx = (px + x) / 2;
      return `C${cx.toFixed(1)},${py.toFixed(1)} ${cx.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }

  const line = bezierLine(pts);
  const last = pts[pts.length - 1];
  const area = `${line} L${(W - pad).toFixed(1)},${H - pad} L${pad},${H - pad} Z`;

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" preserveAspectRatio="none">
        <defs>
          <linearGradient id="dash-area2" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#FF9800" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#FF9800" stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="dash-line2" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#FF9800" />
            <stop offset="100%" stopColor="#E07B25" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((p) => (
          <line key={p} x1={pad} x2={W - pad} y1={pad + (H - pad * 2) * p} y2={pad + (H - pad * 2) * p}
            stroke="currentColor" strokeOpacity="0.07" strokeDasharray="3 5" className="text-[var(--admin-muted)]" />
        ))}
        <path d={area} fill="url(#dash-area2)" />
        <path d={line} fill="none" stroke="url(#dash-line2)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={last[0]} cy={last[1]} r="5" fill="#FF9800" stroke="white" strokeWidth="2" />
      </svg>
    </div>
  );
}
