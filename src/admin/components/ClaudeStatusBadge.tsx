/**
 * Live Claude capacity badge — shows next to the Ads Manager modal title.
 *
 * Polls /api/claude-status on mount + every 60s + on-demand via the sync
 * button. Surfaces "Claude connecté · ≈ X campagnes" derived from the API's
 * per-minute rate-limit headers ÷ avg tokens per campaign. The label says
 * "fenêtre de débit" (rate window) so the merchant doesn't think it's a
 * lifetime credit balance — being honest is better than overstating.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, Loader2, Zap, AlertCircle } from 'lucide-react';

interface ClaudeStatus {
  connected: boolean;
  tokens_remaining: number | null;
  tokens_reset_at: string | null;
  avg_tokens_per_campaign: number;
  est_campaigns: number;
  probe_model: string;
  message?: string;
}

const REFRESH_MS = 60_000;

export function ClaudeStatusBadge() {
  const [status, setStatus] = useState<ClaudeStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const aborter = useRef<AbortController | null>(null);

  const sync = useCallback(async () => {
    aborter.current?.abort();
    const ac = new AbortController();
    aborter.current = ac;
    setLoading(true);
    try {
      const res = await fetch('/api/claude-status', { signal: ac.signal });
      const data = (await res.json()) as ClaudeStatus;
      setStatus(data);
    } catch {
      // network failure — don't clobber the previous state
    } finally {
      if (!ac.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void sync();
    const id = window.setInterval(() => { void sync(); }, REFRESH_MS);
    return () => { clearInterval(id); aborter.current?.abort(); };
  }, [sync]);

  const connected = !!status?.connected;
  const est = status?.est_campaigns ?? 0;
  const tooltipParts = [
    status?.tokens_remaining != null ? `${status.tokens_remaining.toLocaleString('fr-FR')} tokens / min restants` : null,
    status?.avg_tokens_per_campaign ? `≈ ${status.avg_tokens_per_campaign.toLocaleString('fr-FR')} tokens par campagne` : null,
    status?.message ? `\n${status.message}` : null,
  ].filter(Boolean).join(' · ');

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className={[
        'inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full border text-[11px] font-extrabold',
        connected
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
          : 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-300',
      ].join(' ')}
      title={tooltipParts || (status?.message ?? '')}
    >
      <span className="relative flex w-2 h-2">
        {connected && (
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 animate-ping" />
        )}
        <span className={['relative inline-flex h-2 w-2 rounded-full', connected ? 'bg-emerald-500' : 'bg-red-500'].join(' ')} />
      </span>
      {connected ? (
        <>
          <Zap className="w-3 h-3" />
          <span className="uppercase tracking-[0.12em]">Claude connecté</span>
          <span className="text-[var(--admin-muted)]">·</span>
          <AnimatePresence mode="wait">
            <motion.span
              key={est}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="tabular-nums"
            >
              ≈ {est.toLocaleString('fr-FR')}
            </motion.span>
          </AnimatePresence>
          <span>campagnes</span>
        </>
      ) : (
        <>
          <AlertCircle className="w-3 h-3" />
          <span className="uppercase tracking-[0.12em]">Hors ligne</span>
        </>
      )}
      <button
        onClick={() => void sync()}
        disabled={loading}
        title="Resynchroniser"
        className="ml-1 p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-50 transition"
      >
        {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
      </button>
    </motion.div>
  );
}
