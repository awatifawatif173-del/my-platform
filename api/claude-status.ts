/**
 * /api/claude-status — quick health + capacity probe for the Ads modal banner.
 *
 * Anthropic does NOT expose a public "remaining account credits" endpoint, so
 * we use the next-best signal: every Messages API response carries the
 * per-minute rate-limit headers (`anthropic-ratelimit-tokens-remaining` /
 * `anthropic-ratelimit-tokens-reset`). We fire a 1-token probe to read those,
 * then divide tokens-remaining by an estimated tokens-per-campaign average so
 * the UI can show "≈ X campaigns possible in this rate window".
 *
 * Returns within ~300-700 ms typically. The endpoint never blocks any other
 * call — even on failure it returns 200 with `connected:false`.
 */
import Anthropic from '@anthropic-ai/sdk';

interface VercelRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}
interface VercelResponse {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string): void;
  json(payload: unknown): void;
  end(): void;
}

export interface ClaudeStatus {
  connected: boolean;
  /** Per-minute tokens still available (input+output combined when present). */
  tokens_remaining: number | null;
  /** ISO timestamp when the rate window resets. */
  tokens_reset_at: string | null;
  /** Estimated tokens spent per campaign run (heuristic, refined over time). */
  avg_tokens_per_campaign: number;
  /** Approximate number of campaigns possible at the current rate-limit. */
  est_campaigns: number;
  /** Probe model used (cheap by default — does not impact the average). */
  probe_model: string;
  message?: string;
}

const PROBE_MODEL = 'claude-haiku-4-5';
// Sensible default until we have telemetry: small campaigns with the MCP loop
// land between 5k–10k tokens; pick a midpoint that won't over-promise capacity.
const DEFAULT_AVG_PER_CAMPAIGN = 7000;

function avgFromEnv(): number {
  const v = Number(process.env.CAMPAIGN_AVG_TOKENS);
  return Number.isFinite(v) && v > 100 ? v : DEFAULT_AVG_PER_CAMPAIGN;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'GET' && req.method !== 'POST') { res.status(405).json({ connected: false, message: 'Method not allowed' }); return; }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(200).json({
      connected: false,
      tokens_remaining: null,
      tokens_reset_at: null,
      avg_tokens_per_campaign: avgFromEnv(),
      est_campaigns: 0,
      probe_model: PROBE_MODEL,
      message: 'ANTHROPIC_API_KEY non configurée sur Vercel.',
    } satisfies ClaudeStatus);
    return;
  }

  const client = new Anthropic({ apiKey });
  try {
    // 1-token probe. We use the with-response variant to read the rate-limit
    // headers that Anthropic returns on every Messages API response.
    const out = await client.messages
      .create({
        model: PROBE_MODEL,
        max_tokens: 1,
        messages: [{ role: 'user', content: 'ping' }],
      })
      .withResponse();
    const response = out.response;
    const tokensRemainingHdr =
      response.headers.get('anthropic-ratelimit-tokens-remaining') ??
      response.headers.get('anthropic-ratelimit-input-tokens-remaining');
    const tokensResetHdr =
      response.headers.get('anthropic-ratelimit-tokens-reset') ??
      response.headers.get('anthropic-ratelimit-input-tokens-reset');
    const tokensRemaining = tokensRemainingHdr ? Number(tokensRemainingHdr) : null;
    const avg = avgFromEnv();
    const est = tokensRemaining != null && tokensRemaining > 0
      ? Math.max(0, Math.floor(tokensRemaining / avg))
      : 0;
    res.status(200).json({
      connected: true,
      tokens_remaining: Number.isFinite(tokensRemaining ?? NaN) ? tokensRemaining : null,
      tokens_reset_at: tokensResetHdr ?? null,
      avg_tokens_per_campaign: avg,
      est_campaigns: est,
      probe_model: PROBE_MODEL,
    } satisfies ClaudeStatus);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = (err as { status?: number })?.status;
    const auth = status === 401 || status === 403;
    res.status(200).json({
      connected: false,
      tokens_remaining: null,
      tokens_reset_at: null,
      avg_tokens_per_campaign: avgFromEnv(),
      est_campaigns: 0,
      probe_model: PROBE_MODEL,
      message: auth ? 'Clé API Anthropic invalide.' : `Probe Claude indisponible : ${message}`,
    } satisfies ClaudeStatus);
  }
}
