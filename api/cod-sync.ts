/**
 * /api/cod-sync — Vercel serverless function.
 *
 * Direct server-to-server order push to ANY configured COD/shipping carrier,
 * replacing the Google Sheets relay. Called fire-and-forget by the checkout
 * right after the order is saved, so it can NEVER block or roll back checkout.
 *
 * Flow:
 *   1. Resolve the order's carrier (provider slug) + seller_tag (fallback 'us').
 *   2. Look up an ACTIVE apps_integrations row for (provider, seller_tag) — then
 *      (provider, 'us') as a fallback — read server-side with the service-role
 *      key, so the secret never touches the browser. No row → skip gracefully.
 *   3. Build the carrier-specific endpoint + payload (per the adapter) and POST.
 *   4. Log provider / seller_tag / orderId / HTTP status. Failures are swallowed.
 *
 * Server env (Vercel → Settings → Environment Variables):
 *   • SUPABASE_URL                (or VITE_SUPABASE_URL)
 *   • SUPABASE_SERVICE_ROLE_KEY   (preferred — bypasses RLS)
 *       fallback: SUPABASE_ANON_KEY / VITE_SUPABASE_ANON_KEY
 */
import { createClient } from '@supabase/supabase-js';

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

// Honest UA (the working Google Apps Script integration doesn't spoof a
// browser, and a fake browser UA from a datacenter IP can trip bot filters).
const USER_AGENT = 'CauriShop-Sync/1.0 (+https://qas.ma)';

// Bump on every meaningful change so a Test result proves which build is live.
const ENGINE_VERSION = 'cod-sync/v9-secret-rejected';

type ProviderKind = 'apicreate' | 'codzos' | 'unknown';
interface ProviderDef { kind: ProviderKind; endpoint: string; countryInQuery?: boolean }

// Server-side mirror of src/lib/carriers.ts (kept tiny & in sync).
const PROVIDERS: Record<string, ProviderDef> = {
  cod_in_africa: { kind: 'apicreate', endpoint: 'https://api.codinafrica.com/api/orders/apicreate', countryInQuery: false },
  ml_ship_africa: { kind: 'apicreate', endpoint: 'https://api.mlshipafrica.app/api/orders/apicreate', countryInQuery: false },
  codpay: { kind: 'apicreate', endpoint: 'https://api.codpay.net/api/orders/apicreate', countryInQuery: true },
  shipcod: { kind: 'apicreate', endpoint: 'https://api.shipcod.delivery/api/orders/apicreate', countryInQuery: true },
  boxleo: { kind: 'apicreate', endpoint: 'https://boxleo-backend-nml82.ondigitalocean.app/api/orders/apicreate', countryInQuery: true },
  codzos: { kind: 'codzos', endpoint: 'https://codzoss.app/api/v1/orders-create' },
  avolship: { kind: 'unknown', endpoint: '' },
};

interface InternalItem {
  name?: string; code?: string; productId?: string; sku?: string; variant?: string;
  quantity?: number; qty?: number; price?: number; totalPrice?: number;
}
interface InternalOrder {
  id?: string; orderId?: string;
  customerName?: string; fullName?: string;
  phone?: string;
  countryCode?: string; country?: string;
  cityAddress?: string; city?: string; address?: string;
  totalPrice?: number; total?: number;
  storeName?: string;
  note?: string;
  quantity?: number;
  productId?: string;
  items?: InternalItem[];
}
interface CodSyncBody {
  provider?: string;
  sellerTag?: string;
  /** Marks the row as a diagnostic test in the sync log. */
  test?: boolean;
  /** Public Supabase creds from the client (anon key) so the credential lookup
   *  works even when the function has no env vars of its own. */
  sb?: { url?: string; key?: string };
  order: InternalOrder;
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function isBody(b: unknown): b is CodSyncBody {
  return !!b && typeof b === 'object' && !!(b as CodSyncBody).order && typeof (b as CodSyncBody).order === 'object';
}

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined && req.body !== null && typeof req.body !== 'string') return req.body;
  return await new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('error', reject);
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) { reject(e); }
    });
  });
}

function normalizedItems(o: InternalOrder, total: number) {
  const raw = Array.isArray(o.items) && o.items.length > 0 ? o.items : null;
  if (!raw) {
    const ref = o.productId || 'SKU';
    return [{ name: ref, code: ref, sku: ref, variant: '', quantity: num(o.quantity, 1), price: total }];
  }
  return raw.map((it) => {
    const ref = it.code || it.productId || it.sku || it.name || 'SKU';
    return {
      name: it.name || ref,
      code: ref,
      sku: it.sku || ref,
      variant: it.variant || '',
      quantity: num(it.quantity ?? it.qty, 1),
      price: num(it.price ?? it.totalPrice, total),
    };
  });
}

function jsonHeaders(extra?: Record<string, string>) {
  return { 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': USER_AGENT, ...(extra ?? {}) };
}

async function safeText(resp: Response): Promise<string> {
  try { return (await resp.text()).slice(0, 800); } catch { return ''; }
}

/** These carriers often wrap the real result as {content, status, headers} and
 *  still return HTTP 200. Decide success from the INNER status when present. */
function isSuccess(httpStatus: number, text: string): boolean {
  if (httpStatus < 200 || httpStatus >= 300) return false;
  try {
    const j = JSON.parse(text) as { status?: unknown };
    if (typeof j.status === 'number') return j.status >= 200 && j.status < 300;
  } catch { /* not JSON — fall through */ }
  return true;
}

/** Pull a bearer token out of an apilogin response. Guards against the wrapped
 *  error envelope {content:"...", status:400} that this platform returns — an
 *  error message must NEVER be mistaken for a token. */
function extractToken(text: string): string {
  try {
    const j = JSON.parse(text) as { token?: unknown; content?: unknown; status?: unknown };
    // Wrapped error envelope (inner status >= 400) → definitely not a token.
    if (typeof j.status === 'number' && (j.status < 200 || j.status >= 300)) return '';
    if (typeof j.token === 'string' && j.token.length > 6) return j.token;
    const c = j.content;
    if (c && typeof c === 'object' && typeof (c as { token?: unknown }).token === 'string') return (c as { token: string }).token;
    // A bare token string: long, NO spaces, not an error phrase.
    if (typeof c === 'string' && c.length >= 16 && !/\s/.test(c) && !/invalid|denied|error|fail|required|unauthor/i.test(c)) return c;
  } catch { /* not JSON */ }
  return '';
}

interface SendResult { ok: boolean; status: number; response: string; viaToken?: boolean; payload: unknown; trace: string[] }

/** One apilogin attempt — records its result (always with the raw body so the
 *  token structure is visible) and returns a token or ''. */
async function tryLogin(url: string, label: string, headers: Record<string, string>, body: string, trace: string[]): Promise<string> {
  try {
    const r = await fetch(url, { method: 'POST', headers, body });
    const raw = await safeText(r);
    const token = extractToken(raw);
    trace.push(`${label} → HTTP ${r.status} token=${token ? 'yes' : 'no'} :: ${raw.slice(0, 130)}`);
    return token;
  } catch (e) {
    trace.push(`${label} → ERROR ${String(e).slice(0, 70)}`);
    return '';
  }
}

/**
 * Get a bearer token. The platform's docs are wrong about the field names —
 * empirically apilogin accepts `apiKey`/`apiSecret`, not `key`/`secret`. We try
 * the working shapes first, then the documented ones as fallback. Each attempt
 * is traced (with the raw body) so the exact accepted shape + token are visible.
 */
async function multiApiLogin(base: string, key: string, secret: string, trace: string[]): Promise<string> {
  const url = `${base}/api/users/apilogin`;
  const J = { 'Content-Type': 'application/json' };
  const FORM = { 'Content-Type': 'application/x-www-form-urlencoded' };
  const qs = `key=${encodeURIComponent(key)}&secret=${encodeURIComponent(secret)}`;
  // [label, url, headers, body] — cover body / query / header credential placement.
  const attempts: Array<[string, string, Record<string, string>, string]> = [
    ['apilogin body key/secret', url, J, JSON.stringify({ key, secret })],
    ['apilogin query key/secret', `${url}?${qs}`, J, '{}'],
    ['apilogin form key/secret', url, FORM, qs],
    ['apilogin header key/secret', url, { ...J, key, secret }, '{}'],
    ['apilogin header X-API', url, { ...J, 'X-API-Key': key, 'X-API-Secret': secret }, '{}'],
    ['apilogin header api-key', url, { ...J, 'api-key': key, 'api-secret': secret }, '{}'],
    ['apilogin body apiKey/apiSecret', url, J, JSON.stringify({ apiKey: key, apiSecret: secret })],
    ['apilogin body+query', `${url}?${qs}`, J, JSON.stringify({ key, secret })],
  ];
  for (const [label, u, headers, body] of attempts) {
    const tok = await tryLogin(u, label, headers, body, trace);
    if (tok) return tok;
  }
  return '';
}

/**
 * Create the order with a bearer token, trying the ways a token can be carried
 * (the docs say the `x-auth-token` header, but "Invalid token" suggests another
 * carrier convention). Stops at the first success so at most one order is made.
 */
async function multiCreate(def: ProviderDef, token: string, key: string, secret: string, tokenBody: Record<string, unknown>, country: string, trace: string[]): Promise<{ ok: boolean; status: number; response: string }> {
  const q = def.countryInQuery ? `?country=${encodeURIComponent(country)}` : '';
  const variants: Array<[string, string, Record<string, string>, string]> = [
    ['create x-auth-token', `${def.endpoint}${q}`, { 'Content-Type': 'application/json;charset=utf-8', 'x-auth-token': token }, JSON.stringify(tokenBody)],
    ['create x-auth-token+keys', `${def.endpoint}${q}`, { 'Content-Type': 'application/json;charset=utf-8', 'x-auth-token': token }, JSON.stringify({ ...tokenBody, apiKey: key, apiSecret: secret })],
    ['create Bearer', `${def.endpoint}${q}`, { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, JSON.stringify(tokenBody)],
    ['create ?token=', `${def.endpoint}?token=${encodeURIComponent(token)}${def.countryInQuery ? `&country=${encodeURIComponent(country)}` : ''}`, { 'Content-Type': 'application/json' }, JSON.stringify(tokenBody)],
  ];
  for (const [label, url, headers, body] of variants) {
    try {
      const r = await fetch(url, { method: 'POST', headers, body });
      const text = await safeText(r);
      const ok = isSuccess(r.status, text);
      trace.push(`${label} → HTTP ${r.status}${ok ? ' ✓' : ' :: ' + text.slice(0, 90)}`);
      if (ok) return { ok: true, status: r.status, response: text };
    } catch (e) {
      trace.push(`${label} → ERROR ${String(e).slice(0, 60)}`);
    }
  }
  return { ok: false, status: 400, response: 'Toutes les variantes de création ont échoué (voir trace).' };
}

/**
 * The `…/api/orders/apicreate` family (COD in Africa, CodPay, ShipCOD, Boxleo,
 * ML Ship Africa — same white-label COD platform).
 *
 * Attempt 1 is a BYTE-FAITHFUL replica of the carrier's official, proven-working
 * Google Apps Script webhook: query-auth (key+secret in the URL), Content-Type:
 * application/json ONLY (no Accept, no custom User-Agent), and the EXACT body
 * shape — no `source` field, no `sku` field in items — because extra fields /
 * headers are the only thing that differs from the request that works. If that
 * is still rejected, fall back to the documented token flow (apilogin →
 * x-auth-token), whose body DOES include `source` per the docs.
 */
async function sendApiCreate(def: ProviderDef, cred: Cred, o: InternalOrder): Promise<SendResult> {
  const total = num(o.totalPrice ?? o.total);
  const country = o.countryCode || o.country || 'GA';
  // Exactly the fields the working Apps Script sends, in the same order.
  const items = normalizedItems(o, total).map((it) => ({ name: it.name, code: it.code, quantity: it.quantity, price: it.price }));
  const webhookBody = {
    orderId: o.id || o.orderId || '',
    fullName: o.customerName || o.fullName || '',
    phone: o.phone || '',
    country,
    city: o.cityAddress || o.city || '',
    address: o.cityAddress || o.address || '',
    total,
    storeName: o.storeName || 'Cauri Shop',
    items,
  };
  // The token-method body additionally requires `source` (per the docs).
  const tokenBody = { ...webhookBody, source: 'SHEET' };
  const base = (() => { try { return new URL(def.endpoint).origin; } catch { return ''; } })();
  const trace: string[] = [];

  // Attempt 1 — exact Apps Script webhook replica (minimal headers, exact body).
  let url = `${def.endpoint}?key=${encodeURIComponent(cred.api_key)}&secret=${encodeURIComponent(cred.api_secret)}&source=SHEET`;
  if (def.countryInQuery) url += `&country=${encodeURIComponent(country)}`;
  const resp1 = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(webhookBody) });
  const text1 = await safeText(resp1);
  const ok1 = isSuccess(resp1.status, text1);
  trace.push(`webhook query-auth → HTTP ${resp1.status}${ok1 ? ' ✓' : ' :: ' + text1.slice(0, 90)}`);
  if (ok1) return { ok: true, status: resp1.status, response: text1, viaToken: false, payload: webhookBody, trace };

  // Attempt 2 — token flow: try every apilogin shape → x-auth-token → resend.
  if (base) {
    const token = await multiApiLogin(base, cred.api_key, cred.api_secret, trace);
    if (!token) {
      return { ok: false, status: 401, response: 'ML Ship a refusé la clé/secret (apilogin → "invalid access data"). Le SECRET est invalide ou périmé. Recopiez-le depuis ML Ship → Settings → API (bouton Copier), ou cliquez Regenerate, puis réessayez.', viaToken: true, payload: webhookBody, trace };
    }
    const created = await multiCreate(def, token, cred.api_key, cred.api_secret, tokenBody, country, trace);
    return { ok: created.ok, status: created.status, response: created.response, viaToken: true, payload: tokenBody, trace };
  }
  return { ok: false, status: resp1.status, response: text1, viaToken: false, payload: webhookBody, trace };
}

/** CodZoss — POST /api/v1/orders-create, api_token in the body, single product. */
async function sendCodzos(def: ProviderDef, cred: Cred, o: InternalOrder): Promise<SendResult> {
  const total = num(o.totalPrice ?? o.total);
  const items = normalizedItems(o, total);
  const first = items[0];
  const body: Record<string, unknown> = {
    api_token: cred.api_key, // CodZoss uses the single key as api_token
    recipient: o.customerName || o.fullName || '',
    phone: o.phone || '',
    address: o.cityAddress || o.address || o.city || '',
    product_qt: first.quantity,
    product: first.code,
    amount: total,
    country: o.countryCode || o.country || 'TZ',
    city: o.cityAddress || o.city || '',
  };
  if (first.variant) body.variant = first.variant;
  if (o.note) body.note = o.note;
  const resp = await fetch(def.endpoint, { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(body) });
  const text = await safeText(resp);
  const ok = isSuccess(resp.status, text);
  return { ok, status: resp.status, response: text, payload: body, trace: [`orders-create → HTTP ${resp.status}${ok ? ' ✓' : ''}`] };
}

interface Cred { api_key: string; api_secret: string }

/** Build a Supabase client. Prefers the server's own env (service-role is
 *  best — it bypasses RLS); falls back to the public creds the client passed in
 *  (anon key reads apps_integrations via its permissive RLS), so the lookup
 *  works even with zero function env vars configured. */
function serverSupabase(fromClient?: { url?: string; key?: string }) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || fromClient?.url || '';
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    fromClient?.key || '';
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

type SupabaseClientT = NonNullable<ReturnType<typeof serverSupabase>>;

/** Active credential for (provider, sellerTag), falling back to (provider, 'us'). */
async function lookupCredential(
  supabase: SupabaseClientT,
  appSlug: string,
  sellerTag: string,
): Promise<Cred | null> {
  const tags = sellerTag === 'us' ? ['us'] : [sellerTag, 'us'];
  for (const tag of tags) {
    const { data, error } = await supabase
      .from('apps_integrations')
      .select('api_key, api_secret')
      .eq('app_slug', appSlug)
      .eq('seller_tag', tag)
      .eq('is_active', true)
      .maybeSingle();
    if (!error && data && (data as Cred).api_key) return data as Cred;
  }
  return null;
}

/** Best-effort audit log (migration 0016). Never throws; missing table = no-op. */
async function logSync(
  supabase: SupabaseClientT | null,
  row: { order_id: string; provider: string; seller_tag: string; outcome: string; http_status?: number; reason?: string; response?: string; is_test: boolean },
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('carrier_sync_logs').insert({
      order_id: row.order_id,
      provider: row.provider,
      seller_tag: row.seller_tag,
      outcome: row.outcome,
      http_status: row.http_status ?? null,
      reason: row.reason ?? null,
      response: (row.response ?? '').slice(0, 1000),
      is_test: row.is_test,
    });
  } catch { /* table missing / RLS — diagnostics are best-effort */ }
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false, message: 'Method not allowed' }); return; }
  const ok200 = (payload: Record<string, unknown>) => res.status(200).json({ version: ENGINE_VERSION, ...payload });

  let parsed: unknown;
  try { parsed = await readJsonBody(req); }
  catch { res.status(400).json({ ok: false, message: 'Invalid JSON body' }); return; }
  if (!isBody(parsed)) { res.status(400).json({ ok: false, message: 'Body must include { order }' }); return; }

  const provider = (parsed.provider || 'cod_in_africa').trim().toLowerCase();
  const sellerTag = (parsed.sellerTag || '').trim().toLowerCase() || 'us';
  const isTest = parsed.test === true;
  const orderId = parsed.order.id || parsed.order.orderId || '(no-id)';
  const supabase = serverSupabase(parsed.sb);

  const def = PROVIDERS[provider];
  if (!def) {
    await logSync(supabase, { order_id: orderId, provider, seller_tag: sellerTag, outcome: 'skipped', reason: 'unknown_provider', is_test: isTest });
    ok200({ ok: true, skipped: true, reason: 'unknown_provider', provider });
    return;
  }
  if (def.kind === 'unknown' || !def.endpoint) {
    await logSync(supabase, { order_id: orderId, provider, seller_tag: sellerTag, outcome: 'skipped', reason: 'provider_not_wired', is_test: isTest });
    ok200({ ok: true, skipped: true, reason: 'provider_not_wired', provider });
    return;
  }

  if (!supabase) {
    // Can't log either — the env is missing. Surface it loudly to the caller.
    console.warn('[cod-sync] Supabase env not configured; skipping', { provider, sellerTag, orderId });
    ok200({
      ok: false, skipped: true, reason: 'supabase_env_missing', provider,
      hint: 'Set SUPABASE_URL (or VITE_SUPABASE_URL) + a key (SUPABASE_SERVICE_ROLE_KEY or VITE_SUPABASE_ANON_KEY) in Vercel env, then redeploy.',
    });
    return;
  }

  let cred: Cred | null = null;
  try {
    cred = await lookupCredential(supabase, provider, sellerTag);
  } catch (err) {
    await logSync(supabase, { order_id: orderId, provider, seller_tag: sellerTag, outcome: 'error', reason: 'lookup_failed: ' + String(err), is_test: isTest });
    ok200({ ok: false, skipped: true, reason: 'lookup_failed', error: String(err) });
    return;
  }
  if (!cred) {
    await logSync(supabase, { order_id: orderId, provider, seller_tag: sellerTag, outcome: 'skipped', reason: 'no_active_credentials', is_test: isTest });
    ok200({
      ok: false, skipped: true, reason: 'no_active_credentials', provider, sellerTag,
      hint: `No active credentials for (${provider}, ${sellerTag}). Add them under Apps → ${provider} and toggle Actif.`,
    });
    return;
  }

  // Build + send the carrier-specific request (apicreate auto-falls back to the
  // token flow when the carrier demands one).
  try {
    const sent = def.kind === 'codzos'
      ? await sendCodzos(def, cred, parsed.order)
      : await sendApiCreate(def, cred, parsed.order);
    await logSync(supabase, { order_id: orderId, provider, seller_tag: sellerTag, outcome: sent.ok ? 'sent' : 'error', http_status: sent.status, response: sent.response, is_test: isTest });
    ok200({
      ok: sent.ok, provider, sellerTag, orderId, httpStatus: sent.status, response: sent.response,
      viaToken: sent.viaToken, trace: sent.trace,
      sent: isTest ? { endpoint: def.endpoint, payload: sent.payload } : undefined,
    });
  } catch (err) {
    await logSync(supabase, { order_id: orderId, provider, seller_tag: sellerTag, outcome: 'error', reason: 'network: ' + String(err), is_test: isTest });
    ok200({ ok: false, provider, sellerTag, orderId, error: String(err) });
  }
}
