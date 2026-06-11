/**
 * Seller Performance widget — sits next to the New Customers card on the
 * Dashboard overview. Renders a branded bar chart of orders per seller for
 * the active period, with a smooth 0 → target fill animation on mount and a
 * styled SVG hover tooltip exposing per-seller orders, revenue, leads,
 * conversions, and conversion rate.
 *
 * Re-uses the shared SellerPerformanceRow + fetcher from data/db.ts so the
 * dashboard never duplicates the query that powers it.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Loader2, TrendingUp } from 'lucide-react';
import { Card } from './ui/Card';
import { SELLER_ACCOUNTS } from '../contexts/AuthContext';
import { fetchSellerPerformance, type SellerPerformanceRow } from '../data/db';

interface SellerPerformanceWidgetProps {
  start: Date;
  end: Date;
  /** Used as a reload trigger key — e.g. periodKey or refreshNonce. */
  versionKey: string | number;
}

interface HoverInfo {
  row: SellerPerformanceRow;
  displayName: string;
  color: string;
  /** Anchor in SVG-px so the tooltip can position itself relative to the bar. */
  anchorX: number;
  anchorY: number;
}

const CHART_WIDTH = 320;
const CHART_HEIGHT = 160;
const BAR_AREA_TOP = 12;
const BAR_AREA_BOTTOM = CHART_HEIGHT - 28;
const BAR_AREA_LEFT = 12;
const BAR_AREA_RIGHT = CHART_WIDTH - 12;

export function SellerPerformanceWidget({ start, end, versionKey }: SellerPerformanceWidgetProps) {
  const [rows, setRows] = useState<SellerPerformanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchSellerPerformance(start, end)
      .then((res) => { if (!cancelled) setRows(res); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [start.getTime(), end.getTime(), versionKey]);

  // Build the displayed bar set: always show all 3 sellers (even at zero).
  const bars = useMemo(() => {
    const byOwner = new Map(rows.map((r) => [r.owner.toLowerCase(), r] as const));
    return SELLER_ACCOUNTS.map((s) => ({
      seller: s,
      row: byOwner.get(s.username.toLowerCase()) ?? {
        owner: s.username, orders: 0, revenue: 0, leads: 0, conversions: 0, conversionRate: 0,
      },
    }));
  }, [rows]);

  const max = Math.max(1, ...bars.map((b) => b.row.orders));
  const totalOrders = bars.reduce((s, b) => s + b.row.orders, 0);

  const innerW = BAR_AREA_RIGHT - BAR_AREA_LEFT;
  const innerH = BAR_AREA_BOTTOM - BAR_AREA_TOP;
  const slot = innerW / bars.length;
  const barWidth = Math.min(48, slot * 0.55);

  return (
    <Card className="relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF9800]/15 to-violet-500/15 flex items-center justify-center">
          <TrendingUp className="w-4 h-4 text-[#FF9800]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Performance vendeurs</p>
          <p className="text-xl font-extrabold text-[var(--admin-text)] leading-tight">
            {totalOrders.toLocaleString('fr-FR')} <span className="text-xs font-bold text-[var(--admin-muted)]">cmd</span>
          </p>
        </div>
      </div>

      {/* Chart */}
      <div ref={containerRef} className="relative" style={{ minHeight: CHART_HEIGHT }}>
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center text-[var(--admin-muted)]">
            <Loader2 className="w-4 h-4 animate-spin" />
          </div>
        ) : (
          <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} className="w-full h-auto overflow-visible">
            {/* baseline */}
            <line
              x1={BAR_AREA_LEFT} y1={BAR_AREA_BOTTOM} x2={BAR_AREA_RIGHT} y2={BAR_AREA_BOTTOM}
              stroke="var(--admin-border)" strokeDasharray="3 3" strokeWidth={1}
            />
            {bars.map((b, i) => {
              const ratio = b.row.orders / max;
              const barH = Math.max(2, ratio * innerH);
              const x = BAR_AREA_LEFT + i * slot + (slot - barWidth) / 2;
              const y = BAR_AREA_BOTTOM - barH;
              const isHover = hover?.row.owner.toLowerCase() === b.seller.username.toLowerCase();
              return (
                <g key={b.seller.username}>
                  {/* hit-zone — full column width for forgiving hover */}
                  <rect
                    x={BAR_AREA_LEFT + i * slot} y={BAR_AREA_TOP} width={slot} height={innerH}
                    fill="transparent"
                    onMouseEnter={() => setHover({
                      row: b.row,
                      displayName: b.seller.displayName,
                      color: b.seller.avatarColor,
                      anchorX: x + barWidth / 2,
                      anchorY: y,
                    })}
                    onMouseLeave={() => setHover(null)}
                  />
                  {/* animated bar */}
                  <motion.rect
                    initial={{ height: 0, y: BAR_AREA_BOTTOM }}
                    animate={{ height: barH, y }}
                    transition={{ delay: 0.08 + i * 0.08, type: 'spring', stiffness: 140, damping: 18 }}
                    x={x}
                    width={barWidth}
                    rx={6}
                    fill={b.seller.avatarColor}
                    fillOpacity={isHover ? 1 : 0.85}
                    style={{ filter: isHover ? `drop-shadow(0 4px 12px ${b.seller.avatarColor}66)` : undefined, pointerEvents: 'none' }}
                  />
                  {/* value label */}
                  <motion.text
                    x={x + barWidth / 2}
                    y={y - 4}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 + i * 0.08 }}
                    fontSize={11}
                    fontWeight={800}
                    fill="var(--admin-text)"
                    textAnchor="middle"
                  >
                    {b.row.orders}
                  </motion.text>
                  {/* seller name */}
                  <text
                    x={x + barWidth / 2}
                    y={BAR_AREA_BOTTOM + 16}
                    fontSize={10}
                    fontWeight={700}
                    fill="var(--admin-muted)"
                    textAnchor="middle"
                  >
                    {b.seller.displayName}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {/* Hover tooltip */}
        {hover && !loading && (
          <SellerTooltip info={hover} />
        )}
      </div>
    </Card>
  );
}

function SellerTooltip({ info }: { info: HoverInfo }) {
  // Convert the SVG anchor to a percentage of the chart width so the tooltip
  // stays attached visually even when the SVG resizes.
  const xPct = (info.anchorX / CHART_WIDTH) * 100;
  // Clamp the tooltip horizontally so it never overflows the card edge.
  const clamped = Math.min(85, Math.max(15, xPct));
  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18 }}
      className="absolute -translate-x-1/2 -top-2 z-10 pointer-events-none"
      style={{ left: `${clamped}%` }}
    >
      <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl px-3 py-2.5 min-w-[170px]">
        <div className="flex items-center gap-2 mb-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: info.color }}
          />
          <p className="text-xs font-extrabold text-[var(--admin-text)] truncate">{info.displayName}</p>
        </div>
        <ul className="space-y-1 text-[11px] font-medium">
          <Row label="Commandes" value={info.row.orders.toLocaleString('fr-FR')} accent />
          <Row label="Revenu" value={info.row.revenue.toLocaleString('fr-FR')} />
          <Row label="Leads" value={info.row.leads.toLocaleString('fr-FR')} />
          <Row label="Conversions" value={`${info.row.conversions} (${info.row.conversionRate.toFixed(1)}%)`} />
        </ul>
      </div>
    </motion.div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="text-[var(--admin-muted)]">{label}</span>
      <span className={['tabular-nums', accent ? 'font-extrabold text-[#FF9800]' : 'font-bold text-[var(--admin-text)]'].join(' ')}>{value}</span>
    </li>
  );
}
