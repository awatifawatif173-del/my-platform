/**
 * /api/pipboard-resources — list the ad accounts + pixels reachable through
 * Pipboard's MCP server, with FRIENDLY NAMES.
 *
 * The Ads modal shows two dropdowns at the top: "Ad Account" and "Pixel".
 * Users pick by name; the backend forwards the id to the launch endpoint. To
 * get the human-readable list we ask Claude (Haiku — cheapest) to call the
 * Pipboard MCP tool that lists ad accounts / pixels and return a strict JSON
 * object. We don't hard-code Pipboard tool names — the model picks the right
 * one from the MCP tool descriptions. If Pipboard doesn't expose a listing
 * tool, the response carries an empty list and a message explaining it.
 *
 * Cached in memory for 10 minutes (so reopening the modal is instant and
 * doesn't burn tokens). Pass ?refresh=1 to force a refetch.
 */
import Anthropic from '@anthropic-ai/sdk';

interface VercelRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
}
interface VercelResponse {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string): void;
  json(payload: unknown): void;
  end(): void;
}

export interface PipboardResource { id: string; name: string; }
export interface PipboardResources {
  ad_accounts: PipboardResource[];
  pixels: PipboardResource[];
  cached: boolean;
  message?: string;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
let cached: { at: number; data: PipboardResources } | null = null;

function isResource(x: unknown): x is PipboardResource {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return typeof o.id === 'string' && typeof o.name === 'string';
}

function parsePayload(rawText: string): { ad_accounts: PipboardResource[]; pixels: PipboardResource[] } {
  // Try the entire string first, then fall back to extracting the first {...} block.
  const tryParse = (s: string) => { try { return JSON.parse(s); } catch { return null; } };
  let json: unknown = tryParse(rawText);
  if (!json) {
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) json = tryParse(match[0]);
  }
  const o = (json && typeof json === 'object') ? json as Record<string, unknown> : {};
  const ad_accounts = Array.isArray(o.ad_accounts) ? o.ad_accounts.filter(isResource) : [];
  const pixels = Array.isArray(o.pixels) ? o.pixels.filter(isResource) : [];
  return { ad_accounts, pixels };
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'GET') { res.status(405).json({ message: 'Method not allowed' }); return; }

  const url = new URL(req.url ?? '/api/pipboard-resources', 'http://localhost');
  const forceRefresh = url.searchParams.get('refresh') === '1';

  if (!forceRefresh && cached && Date.now() - cached.at < CACHE_TTL_MS) {
    res.status(200).json({ ...cached.data, cached: true });
    return;
  }

  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
  const PIPBOARD_URL = process.env.PIPBOARD_URL;
  const PIPBOARD_TOKEN = process.env.PIPBOARD_TOKEN;
  if (!ANTHROPIC_API_KEY || !PIPBOARD_URL || !PIPBOARD_TOKEN) {
    const payload: PipboardResources = {
      ad_accounts: [], pixels: [], cached: false,
      message: 'Configurez ANTHROPIC_API_KEY, PIPBOARD_URL, PIPBOARD_TOKEN dans Vercel.',
    };
    res.status(200).json(payload);
    return;
  }

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
  try {
    const result = await (client.messages as unknown as {
      create: (p: Record<string, unknown>) => Promise<{
        content: Array<{ type: string; text?: string }>;
      }>;
    }).create({
      model: 'claude-haiku-4-5',
      max_tokens: 2048,
      system: 'You only respond with a single JSON object. No prose, no markdown fences. Pick the appropriate Pipboard MCP tool(s) to list ad accounts and pixels.',
      messages: [{
        role: 'user',
        content: 'Use the Pipboard MCP tools to list all available ad accounts and all available Meta pixels. Reply ONLY with this exact JSON shape:\n{"ad_accounts":[{"id":"<id>","name":"<human readable>"}],"pixels":[{"id":"<id>","name":"<human readable>"}]}\nNo other text.',
      }],
      mcp_servers: [{
        type: 'url',
        url: PIPBOARD_URL,
        name: 'pipboard',
        authorization_token: PIPBOARD_TOKEN,
      }],
      betas: ['mcp-client-2025-04-04'],
    });

    const text = result.content
      .filter((b): b is { type: 'text'; text: string } => b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text).join('').trim();

    const parsed = parsePayload(text);
    const payload: PipboardResources = { ...parsed, cached: false };
    if (parsed.ad_accounts.length === 0 && parsed.pixels.length === 0) {
      payload.message = `Pipboard n'a renvoyé ni ad accounts ni pixels. Vérifie que ton MCP expose un outil de listing, ou retente avec ?refresh=1.`;
    }
    cached = { at: Date.now(), data: payload };
    res.status(200).json(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(200).json({
      ad_accounts: [], pixels: [], cached: false,
      message: `Erreur Pipboard : ${message}`,
    } satisfies PipboardResources);
  }
}
