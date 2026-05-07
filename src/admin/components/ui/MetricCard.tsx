import { motion } from 'motion/react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from './Card';
import { Sparkline } from './Sparkline';

interface MetricCardProps {
  label: string;
  value: string;
  change: number;
  trend: number[];
  accent: string;
  delay?: number;
}

export function MetricCard({ label, value, change, trend, accent, delay = 0 }: MetricCardProps) {
  const positive = change >= 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: 'easeOut' }}
    >
      <Card className="relative overflow-hidden group hover:shadow-[0_4px_8px_rgba(0,0,0,0.06),0_24px_48px_-16px_rgba(0,0,0,0.12)] transition-shadow">
        <div
          aria-hidden
          className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity"
          style={{ backgroundColor: accent }}
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{label}</p>
            <p className="mt-2 text-2xl font-extrabold text-[var(--admin-text)] tracking-tight tabular-nums">{value}</p>
            <div className="mt-2 inline-flex items-center gap-1 text-xs font-bold">
              <span
                className={[
                  'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full',
                  positive
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-red-500/10 text-red-600 dark:text-red-400',
                ].join(' ')}
              >
                {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {positive ? '+' : ''}{change.toFixed(1)}%
              </span>
              <span className="text-[var(--admin-muted)] font-medium">vs mois dernier</span>
            </div>
          </div>
          <div className="shrink-0">
            <Sparkline data={trend} color={accent} width={96} height={40} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
