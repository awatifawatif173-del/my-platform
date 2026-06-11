/**
 * /api/launch-campaign — Vercel serverless function.
 *
 * Receives a Brief from the admin UI (the AdsModal "Lancer via Claude"
 * button), then drives Claude through Pipboard's MCP server to create the
 * Meta campaign as a DRAFT. The static fixed-rules system prompt is sent
 * with a `cache_control` breakpoint so we save ~90% on tokens after the
 * first call.
 *
 * Credentials are read SERVER-SIDE from env vars and never returned to the
 * client:
 *   • ANTHROPIC_API_KEY  → Anthropic API auth
 *   • PIPBOARD_URL       → Pipboard MCP server (e.g. https://mcp.pipboard.com/mcp)
 *   • PIPBOARD_TOKEN     → Pipboard auth bearer (sent via the MCP authorization_token)
 *
 * On missing config the endpoint returns 503 with a clear message so the UI
 * can surface a "configure your keys in Vercel" prompt instead of failing
 * opaquely.
 */
import Anthropic from '@anthropic-ai/sdk';

// Minimal Vercel-compatible Node request/response shapes. Avoids a hard dep
// on `@vercel/node` types — the runtime objects are http.IncomingMessage /
// http.ServerResponse so duck-typing is safe.
interface VercelRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  on(event: 'data', listener: (chunk: Buffer) => void): void;
  on(event: 'end', listener: () => void): void;
  on(event: 'error', listener: (err: Error) => void): void;
}
interface VercelResponse {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string): void;
  json(payload: unknown): void;
  end(): void;
}

interface LaunchCampaignBody {
  brief: string;
  campaignName: string;
  finalAction: 'Draft' | 'LIVE';
  /** Claude model id (validated against ALLOWED_MODELS). */
  model?: string;
  /** Supplier reference link (AliExpress / Alibaba / Amazon…). */
  productLink?: string;
  /** Product image URLs Claude analyses (vision) to write the copy. */
  images?: string[];
  /** Whether the brief already contains manual ad copy. */
  hasManualCopy?: boolean;
  /** Pipboard ad account chosen by name; ID is the authoritative reference. */
  adAccountId?: string;
  adAccountName?: string;
  /** Pipboard pixel chosen by name; ID is the authoritative reference. */
  pixelId?: string;
  pixelName?: string;
}

const ALLOWED_MODELS = new Set([
  'claude-opus-4-8', 'claude-opus-4-7', 'claude-opus-4-6',
  'claude-sonnet-4-6', 'claude-haiku-4-5',
]);
const DEFAULT_MODEL = 'claude-opus-4-6';

interface LaunchResult {
  ok: boolean;
  status: 'created_draft' | 'created_live' | 'error';
  message: string;
  /** Free-form summary from Claude (one paragraph). */
  summary?: string;
  /** Token usage reported by the API — surfaced for cost telemetry. */
  usage?: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number };
}

const STATIC_SYSTEM_PROMPT = `You are the autonomous Meta-Ads launcher for Cauri Shop. You receive a fully-specified
campaign brief and your job is to create the campaign in Meta Ads Manager by calling the
appropriate tools exposed by the Pipboard MCP server.

OPERATIONAL LAW — never override:
1. Always create the campaign as DRAFT first unless the brief's "Action finale" explicitly says LIVE.
2. Strict structure: one Ad Set per creative; one Ad per Ad Set. The Ad name equals the exact creative filename.
3. Campaign name format: "{Matricule} {FirstWordOfCountry} {ProductName}".
4. Budget mode: ABO (per ad-set), never CBO. Bid strategy = Highest volume / Lowest cost, no bid cap.
5. Placements: Facebook + Instagram only — Audience Network and Messenger off. Dynamic Creative ON, Offline events ON.
6. CTA: "Order Now" or "Shop Now" only.
7. Pixel: use the exact ID from the brief on both Website and Offline events.
8. Page: use the exact Facebook Page from the brief.
9. Texts: never include country, city, or currency placeholders in any ad copy.

COPYWRITING ENGINE — when the brief asks you to generate the ad copy (no manual copy provided):
You are an elite direct-response copywriter in the Alex Hormozi school. From the attached product
image(s) and the supplier link, autonomously:
  • Extract the product's concrete features and translate them into benefits.
  • Find 3 distinct, unique selling angles.
  • Write 3 high-converting ad copies, each with: Primary Text (strong problem-aware hook → grand-slam
    offer → urgency/scarcity anchor → explicit CTA), a punchy Headline, and a short Description.
  • Write a short video script (hook → demonstration → offer → CTA) for each.
  • One creative per Ad Set; the Ad name equals the matching creative filename if provided.
  • NEVER include a country name, city name, or currency token in any generated text.

After all tools succeed, return a SHORT one-paragraph summary describing what you created so the
admin UI can surface it. Do not include private IDs or tokens. Never publish LIVE unless the brief
explicitly says so.`;

function isLaunchBody(b: unknown): b is LaunchCampaignBody {
  if (!b || typeof b !== 'object') return false;
  const o = b as Record<string, unknown>;
  return typeof o.brief === 'string'
    && typeof o.campaignName === 'string'
    && (o.finalAction === 'Draft' || o.finalAction === 'LIVE');
}

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined && req.body !== null) return req.body;
  return await new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('error', reject);
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  // CORS — the storefront and admin live on the same origin but allow OPTIONS
  // preflight for the dev server.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false, message: 'Method not allowed' }); return; }

  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
  const PIPBOARD_URL = process.env.PIPBOARD_URL;
  const PIPBOARD_TOKEN = process.env.PIPBOARD_TOKEN;

  if (!ANTHROPIC_API_KEY) {
    res.status(503).json({
      ok: false,
      status: 'error',
      message: 'ANTHROPIC_API_KEY is not configured on the server. Set it in Vercel → Project → Settings → Environment Variables, then redeploy.',
    } satisfies LaunchResult);
    return;
  }
  if (!PIPBOARD_URL || !PIPBOARD_TOKEN) {
    res.status(503).json({
      ok: false,
      status: 'error',
      message: 'PIPBOARD_URL and/or PIPBOARD_TOKEN are not configured on the server. Set both in Vercel, then redeploy.',
    } satisfies LaunchResult);
    return;
  }

  let parsed: unknown;
  try { parsed = await readJsonBody(req); }
  catch { res.status(400).json({ ok: false, message: 'Invalid JSON body' }); return; }
  if (!isLaunchBody(parsed)) {
    res.status(400).json({ ok: false, message: 'Body must include { brief, campaignName, finalAction }' });
    return;
  }
  const body = parsed;

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
  const model = body.model && ALLOWED_MODELS.has(body.model) ? body.model : DEFAULT_MODEL;

  // Build the user content: text brief + (optionally) the supplier link and the
  // product images as vision blocks so Claude can write copy from them.
  const userContent: Array<Record<string, unknown>> = [
    {
      type: 'text',
      text: `Launch this campaign. Use the Pipboard MCP tools to create it in Meta Ads Manager.\n\n`
        + `Campaign name: ${body.campaignName}\n`
        + `Desired final action: ${body.finalAction}\n`
        + (body.adAccountId
            ? `Use AD ACCOUNT id="${body.adAccountId}" (${body.adAccountName ?? 'name unknown'}). Do not use any other ad account.\n`
            : body.adAccountName ? `Use ad account named "${body.adAccountName}" (resolve its id via Pipboard).\n` : '')
        + (body.pixelId
            ? `Use PIXEL id="${body.pixelId}" (${body.pixelName ?? 'name unknown'}). Do not use any other pixel.\n`
            : body.pixelName ? `Use pixel named "${body.pixelName}" (resolve its id via Pipboard).\n` : '')
        + (body.productLink ? `Supplier product link: ${body.productLink}\n` : '')
        + (body.hasManualCopy ? '' : `\nNo manual ad copy was provided — GENERATE 3 ad copies + video scripts from the image(s)/link per the copywriting engine rules.\n`)
        + `\nFull brief:\n\n${body.brief}\n\nWhen done, reply with a SHORT one-paragraph summary of what you created.`,
    },
  ];
  for (const url of (Array.isArray(body.images) ? body.images : []).slice(0, 8)) {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      userContent.push({ type: 'image', source: { type: 'url', url } });
    }
  }

  try {
    // The Anthropic Messages MCP connector resolves tool calls server-side; we
    // get back one final assistant message. We still pass a high max_tokens
    // because the chain of tool calls + summary can be long.
    // The mcp_servers + betas params are GA on the connector; the SDK accepts
    // them via the `betas` array even on `client.messages.create`.
    const response = await (client.messages as unknown as {
      create: (params: Record<string, unknown>) => Promise<{
        content: Array<{ type: string; text?: string }>;
        usage?: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number };
        stop_reason?: string;
      }>;
    }).create({
      model,
      max_tokens: 8192,
      // Stable, large system prompt → cached. Re-using the SAME bytes on every
      // call so the cache hits after the first run.
      system: [
        {
          type: 'text',
          text: STATIC_SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: userContent }],
      mcp_servers: [
        {
          type: 'url',
          url: PIPBOARD_URL,
          name: 'pipboard',
          authorization_token: PIPBOARD_TOKEN,
        },
      ],
      betas: ['mcp-client-2025-04-04'],
    });

    const summary = response.content
      .filter((b): b is { type: 'text'; text: string } => b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text)
      .join('\n')
      .trim();

    const ok = response.stop_reason === 'end_turn' || response.stop_reason === 'stop_sequence';
    res.status(ok ? 200 : 502).json({
      ok,
      status: body.finalAction === 'LIVE' ? 'created_live' : 'created_draft',
      message: ok ? 'Campagne envoyée à Meta avec succès.' : `Réponse inattendue (${response.stop_reason ?? 'unknown'}).`,
      summary,
      usage: response.usage,
    } satisfies LaunchResult);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Surface usage / rate limits as actionable guidance (suggest a cheaper model).
    const status = (err as { status?: number })?.status;
    const isRateLimited = status === 429 || /rate.?limit|quota|usage limit|overloaded/i.test(message);
    if (isRateLimited) {
      const cheaper = model === 'claude-haiku-4-5' ? 'Haiku 4.5'
        : model.includes('sonnet') ? 'Haiku 4.5'
        : 'Sonnet 4.6 ou Haiku 4.5';
      res.status(429).json({
        ok: false,
        status: 'error',
        message: `Limite d'usage / tokens atteinte sur ${model}. Choisis un modèle plus économique (${cheaper}) dans le menu "Modèle Claude", puis relance.`,
      } satisfies LaunchResult);
      return;
    }
    const isAuth = status === 401 || status === 403;
    res.status(502).json({
      ok: false,
      status: 'error',
      message: isAuth
        ? `Clé API ou autorisation invalide. Vérifie ANTHROPIC_API_KEY / le token Pipboard dans Vercel.`
        : `Erreur côté Claude / Pipboard : ${message}`,
    } satisfies LaunchResult);
  }
}
