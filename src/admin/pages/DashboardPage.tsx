import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, ArrowRight, Eye, ShoppingBag, TrendingUp, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Sparkline } from '../components/ui/Sparkline';
import { WorldMap } from '../components/WorldMap';
import { ORDER_STATUSES, AdminOrder } from '../data/mock';
import { fetchOrders, subscribeToOrders } from '../data/db';
import { fetchLiveSessions, subscribeToSessions } from '../../lib/tracking';
import { fetchConversionStats, type ConversionStats } from '../../lib/views';
import { useLocale } from '../contexts/LocaleContext';
import { flagEmoji, countryFromMarket } from '../../lib/flags';

type Period = 'today' | '7d' | 'month' | 'year';

function periodCutoff(period: Period): Date {
  const now = new Date();
  switch (period) {
    case 'today':  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case '7d':     return new Date(now.getTime() - 7 * 86400000);
    case 'month':  return new Date(now.getFullYear(), now.getMonth(), 1);
    case 'year':   return new Date(now.getFullYear(), 0, 1);
  }
}

function formatFCFA(n: number): string {
  return n.toLocaleString('fr-FR') + ' FCFA';
}

export function DashboardPage() {
  const { t } = useLocale();
  const [period, setPeriod] = useState<Period>('month');
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [liveCount, setLiveCount] = useState(0);
  const [conv, setConv] = useState<ConversionStats>({ viewers: 0, conversions: 0, rate: 0 });

  // Fetch orders
  useEffect(() => {
    fetchOrders().then(setOrders);
    const unsub = subscribeToOrders((newOrder) => {
      setOrders((prev) => prev.some((o) => o.id === newOrder.id) ? prev : [newOrder, ...prev]);
    });
    return unsub;
  }, []);

  // Track live visitors from sessions
  useEffect(() => {
    const refresh = async () => setLiveCount((await fetchLiveSessions()).length);
    refresh();
    const unsub = subscribeToSessions(refresh);
    const poll = window.setInterval(refresh, 30_000);
    return () => { unsub(); clearInterval(poll); };
  }, []);

  // Real conversion rate (unique product-page visitors → orders), per period.
  useEffect(() => {
    void fetchConversionStats({ since: periodCutoff(period) }).then(setConv);
  }, [period]);

  // Filter orders by period and compute real KPIs
  const cutoff = periodCutoff(period);
  const periodOrders = orders.filter((o) => new Date(o.date) >= cutoff);
  const orderCount = periodOrders.length;
  const revenue = periodOrders.reduce((s, o) => s + o.total, 0);
  const aov = orderCount > 0 ? Math.round(revenue / orderCount) : 0;
  const uniqueCustomers = new Set(periodOrders.map((o) => o.customerPhone)).size;
  // Conversion: converted unique product-page visitors / unique visitors (real).
  const conversion = conv.rate > 0 ? conv.rate.toFixed(2) + '%' : '0%';

  const recentOrders = orders.slice(0, 6);

  // Real order activity trend over the selected period (12 buckets) for the
  // decorative sparklines — no more random shapes.
  const orderTrend = useMemo(() => {
    const buckets = 12;
    const arr = Array.from({ length: buckets }, () => 0);
    const start = cutoff.getTime();
    const span = Math.max(1, Date.now() - start);
    for (const o of periodOrders) {
      let idx = Math.floor(((new Date(o.date).getTime() - start) / span) * buckets);
      idx = Math.max(0, Math.min(buckets - 1, idx));
      arr[idx]++;
    }
    return arr;
  }, [periodOrders, cutoff]);
  const hasTrend = periodOrders.length > 0;

  const PERIODS: { code: Period; label: string }[] = [
    { code: 'today', label: t('period.today') },
    { code: '7d',    label: t('period.7days') },
    { code: 'month', label: t('period.month') },
    { code: 'year',  label: t('period.year') },
  ];

  const KPIS = [
    { label: t('kpi.visitors'),     value: liveCount.toString(),                       accent: '#FF9800' },
    { label: t('kpi.orders'),       value: orderCount.toString(),                       accent: '#10B981' },
    { label: t('kpi.revenue'),      value: formatFCFA(revenue),                         accent: '#6366F1' },
    { label: t('kpi.conversion'),   value: conversion,                                  accent: '#F59E0B' },
    { label: t('kpi.basket'),       value: formatFCFA(aov),                             accent: '#EC4899' },
    { label: t('kpi.newCustomers'), value: uniqueCustomers.toString(),                  accent: '#06B6D4' },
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

      {/* Top: KPIs (left, 2/3) + World Map (right, 1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* KPIs grid 3×2 — left */}
        <div className="xl:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {KPIS.map((k, i) => (
            <KpiCard key={k.label} {...k} delay={i * 0.04} />
          ))}
        </div>

        {/* Live + World Map — right (smaller) */}
        <Card className="relative overflow-hidden">
          <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#FF9800]/6 via-transparent to-emerald-500/4 pointer-events-none" />
          <div className="relative flex items-center gap-3 mb-3">
            <div className="relative w-9 h-9 shrink-0 rounded-xl bg-emerald-500/15 flex items-center justify-center">
              <Activity className="w-4 h-4 text-emerald-500" />
              <span className="absolute -top-0.5 -right-0.5 flex">
                <span className="absolute inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 opacity-60 animate-ping" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--admin-surface)]" />
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-emerald-600">{t('dashboard.live')}</p>
              <p className="font-extrabold text-[var(--admin-text)] text-xs leading-tight">{t('dashboard.liveVisitors')}</p>
            </div>
            <motion.span
              key={liveCount}
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-3xl font-extrabold tabular-nums text-[var(--admin-text)] leading-none"
            >
              {liveCount}
            </motion.span>
          </div>
          <WorldMap small />
        </Card>
      </div>

      {/* Daily revenue / quick stats strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF9800]/15 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-[#FF9800]" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('dashboard.todayOrders')}</p>
              <p className="text-xl font-extrabold text-[var(--admin-text)]">{orderCount}</p>
            </div>
          </div>
          <Sparkline data={hasTrend ? orderTrend : [0,0,0,0,0,0,0,0,0,0,0,0]} color="#FF9800" width={260} height={44} />
        </Card>
        <Card>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 flex items-center justify-center">
              <Eye className="w-4 h-4 text-indigo-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('dashboard.productViews')}</p>
              <p className="text-xl font-extrabold text-[var(--admin-text)]">{conv.viewers}</p>
            </div>
          </div>
          <Sparkline data={hasTrend ? orderTrend : [0,0,0,0,0,0,0,0,0,0,0,0]} color="#6366F1" width={260} height={44} />
        </Card>
        <Card>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 flex items-center justify-center">
              <Users className="w-4 h-4 text-cyan-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{t('dashboard.newCustomers')}</p>
              <p className="text-xl font-extrabold text-[var(--admin-text)]">{uniqueCustomers}</p>
            </div>
          </div>
          <Sparkline data={hasTrend ? orderTrend : [0,0,0,0,0,0,0,0,0,0,0,0]} color="#06B6D4" width={260} height={44} />
        </Card>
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
        {recentOrders.length === 0 ? (
          <div className="p-12 text-center text-sm text-[var(--admin-muted)] font-medium">
            {t('orders.noOrders')}
          </div>
        ) : (
          <ul className="divide-y divide-[var(--admin-border)]">
            {recentOrders.map((o) => {
              const status = ORDER_STATUSES.find((s) => s.code === o.status)!;
              const date = new Date(o.date);
              const cc = countryFromMarket(o.market);
              return (
                <li key={o.id} className="flex items-center gap-3 p-4 hover:bg-[var(--admin-hover)] transition-colors">
                  {o.items[0]?.image ? (
                    <img src={o.items[0].image} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-[var(--admin-hover)] flex items-center justify-center shrink-0 text-base">🛍</div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[var(--admin-text)] text-sm truncate flex items-center gap-1.5">
                      <span className="text-base leading-none">{flagEmoji(cc)}</span>
                      {o.customerName}
                    </p>
                    <p className="text-xs text-[var(--admin-muted)] truncate">
                      {o.id} · {date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <span
                    className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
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
        )}
      </Card>
    </div>
  );
}

function KpiCard({ label, value, accent, delay = 0 }: { label: string; value: string; accent: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
    >
      <Card className="relative overflow-hidden">
        <span aria-hidden className="absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl opacity-30 pointer-events-none" style={{ backgroundColor: accent }} />
        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{label}</p>
        <p className="text-xl sm:text-2xl font-extrabold text-[var(--admin-text)] tracking-tight tabular-nums mt-1">{value}</p>
        <div className="mt-2 flex items-center gap-1">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600">
            <TrendingUp className="w-2.5 h-2.5" /> Live
          </span>
        </div>
      </Card>
    </motion.div>
  );
}
