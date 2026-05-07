import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, ArrowRight, Eye, ShoppingBag, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { MetricCard } from '../components/ui/MetricCard';
import { Sparkline } from '../components/ui/Sparkline';
import { KPI_DATA, MOCK_ORDERS, ORDER_STATUSES } from '../data/mock';

export function DashboardPage() {
  const [live, setLive] = useState(28);

  // Live visitor jitter
  useEffect(() => {
    const id = setInterval(() => {
      setLive((prev) => Math.max(8, Math.min(64, prev + Math.round((Math.random() - 0.5) * 6))));
    }, 1800);
    return () => clearInterval(id);
  }, []);

  const recentOrders = MOCK_ORDERS.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header strip with period selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--admin-text)] tracking-tight">Vue d'ensemble</h2>
          <p className="text-xs font-medium text-[var(--admin-muted)] mt-0.5">Données par défaut : ce mois-ci.</p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          {['Aujourd\'hui', '7 jours', 'Ce mois', 'Cette année'].map((p, i) => (
            <button
              key={p}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-colors',
                i === 2
                  ? 'bg-[#FF9800] text-white shadow-sm shadow-[#FF9800]/30'
                  : 'text-[var(--admin-text-soft)] hover:text-[var(--admin-text)]',
              ].join(' ')}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Live visitors strip */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="relative overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-br from-[#FF9800]/8 via-transparent to-emerald-500/5 pointer-events-none"
          />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative w-12 h-12 shrink-0 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                <Activity className="w-5 h-5 text-emerald-500" />
                <span className="absolute -top-0.5 -right-0.5 flex">
                  <span className="absolute inline-flex h-3 w-3 rounded-full bg-emerald-500 opacity-60 animate-ping" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-[var(--admin-surface)]" />
                </span>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">En direct</p>
                <p className="font-extrabold text-[var(--admin-text)] text-lg leading-tight">Visiteurs sur le site</p>
                <p className="text-xs text-[var(--admin-muted)] font-medium mt-0.5">
                  Mis à jour il y a quelques secondes · Trafic stable.
                </p>
              </div>
            </div>
            <div className="flex items-end gap-3">
              <motion.span
                key={live}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-4xl sm:text-5xl font-extrabold tabular-nums text-[var(--admin-text)] leading-none"
              >
                {live}
              </motion.span>
              <Sparkline
                data={Array.from({ length: 18 }).map((_, i) => 12 + Math.sin(i / 1.6) * 6 + Math.random() * 4)}
                color="#10B981"
                width={140}
                height={42}
              />
            </div>
          </div>
        </Card>
      </motion.div>

      {/* KPI grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {KPI_DATA.map((k, i) => (
          <MetricCard key={k.label} {...k} delay={i * 0.05} />
        ))}
      </div>

      {/* Two-column: Sales chart + Recent orders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Performance</p>
              <h3 className="font-extrabold text-[var(--admin-text)] text-base">Chiffre d'affaires par jour</h3>
            </div>
            <Link to="/admin/statistics" className="text-xs font-bold text-[#FF9800] hover:underline inline-flex items-center gap-1">
              Voir tout <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <BigChart />
        </Card>

        {/* Quick stats */}
        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-[#FF9800]/15 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-[#FF9800]" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Commandes du jour</p>
                <p className="text-xl font-extrabold text-[var(--admin-text)]">38</p>
              </div>
            </div>
            <Sparkline data={[3, 5, 4, 7, 6, 8, 12, 10, 14, 16, 18, 22]} color="#FF9800" width={260} height={48} />
          </Card>
          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                <Eye className="w-4 h-4 text-indigo-500" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Vues produits</p>
                <p className="text-xl font-extrabold text-[var(--admin-text)]">4 218</p>
              </div>
            </div>
            <Sparkline data={[40, 52, 48, 60, 58, 72, 80, 76, 90, 98, 110, 124]} color="#6366F1" width={260} height={48} />
          </Card>
          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 flex items-center justify-center">
                <Users className="w-4 h-4 text-cyan-500" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Nouveaux clients</p>
                <p className="text-xl font-extrabold text-[var(--admin-text)]">19</p>
              </div>
            </div>
            <Sparkline data={[1, 2, 3, 3, 4, 5, 6, 6, 7, 8, 9, 11]} color="#06B6D4" width={260} height={48} />
          </Card>
        </div>
      </div>

      {/* Recent orders */}
      <Card padded={false}>
        <div className="flex items-center justify-between p-5 border-b border-[var(--admin-border)]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Activité récente</p>
            <h3 className="font-extrabold text-[var(--admin-text)] text-base">Dernières commandes</h3>
          </div>
          <Link to="/admin/orders" className="text-xs font-bold text-[#FF9800] hover:underline inline-flex items-center gap-1">
            Voir toutes <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <ul className="divide-y divide-[var(--admin-border)]">
          {recentOrders.map((o) => {
            const status = ORDER_STATUSES.find((s) => s.code === o.status)!;
            return (
              <li key={o.id} className="flex items-center gap-3 p-4 hover:bg-[var(--admin-hover)] transition-colors">
                <img src={o.items[0].image} alt="" className="w-10 h-10 rounded-lg object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[var(--admin-text)] text-sm truncate">{o.customerName}</p>
                  <p className="text-xs text-[var(--admin-muted)] truncate">{o.id} · {o.market}</p>
                </div>
                <span
                  className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full"
                  style={{ color: status.color, backgroundColor: status.color + '20' }}
                >
                  {status.label}
                </span>
                <p className="font-extrabold text-[var(--admin-text)] text-sm whitespace-nowrap tabular-nums">
                  {o.total.toLocaleString('fr-FR')} <span className="text-[10px] text-[var(--admin-muted)]">FCFA</span>
                </p>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

/* ── Big area chart (pure SVG) ─────────────────────────────── */
function BigChart() {
  const data = [12, 18, 15, 22, 28, 24, 32, 38, 35, 42, 48, 46, 52, 60, 58, 64, 72, 68, 78, 84, 80, 88, 96, 92, 102, 110, 108, 118, 124, 130];
  const W = 720;
  const H = 220;
  const pad = 24;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const stepX = (W - pad * 2) / (data.length - 1);
  const points = data.map((v, i) => {
    const x = pad + i * stepX;
    const y = H - pad - ((v - min) / range) * (H - pad * 2);
    return [x, y] as const;
  });
  const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${W - pad},${H - pad} L${pad},${H - pad} Z`;

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" preserveAspectRatio="none">
        <defs>
          <linearGradient id="dash-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#FF9800" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FF9800" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dash-line" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#FF9800" />
            <stop offset="100%" stopColor="#E07B25" />
          </linearGradient>
        </defs>
        {/* Grid lines */}
        {[0.25, 0.5, 0.75].map((p) => (
          <line key={p} x1={pad} x2={W - pad} y1={pad + (H - pad * 2) * p} y2={pad + (H - pad * 2) * p} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 4" />
        ))}
        <path d={area} fill="url(#dash-area)" />
        <path d={line} fill="none" stroke="url(#dash-line)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="5" fill="#FF9800" stroke="white" strokeWidth="2" />
      </svg>
    </div>
  );
}
