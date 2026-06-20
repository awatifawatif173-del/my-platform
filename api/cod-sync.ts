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

// Browser-like UA so a carrier WAF doesn't reject a "headless" request.
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// Bump on every meaningful change so a Test result proves which build is live.
const ENGINE_VERSION = 'cod-sync/v3-token-trace';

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

interface SendResult { status: number; response: string; viaToken?: boolean; payload: unknown; trace: string[] }

/** Get a short-lived bearer token from a carrier's apilogin endpoint. */
async function apiLogin(base: string, key: string, secret: string): Promise<{ token: string; status: number; raw: string }> {
  try {
    const r = await fetch(`${base}/api/users/apilogin`, {
      method: 'POST', headers: jsonHeaders(), body: JSON.stringify({ key, secret }),
    });
    const raw = await safeText(r);
    let token = '';
    try { token = (JSON.parse(raw) as { token?: string }).token || ''; } catch { /* non-json */ }
    return { token, status: r.status, raw };
  } catch (e) {
    return { token: '', status: 0, raw: String(e) };
  }
}

/**
 * The `…/api/orders/apicreate` family (COD in Africa, CodPay, ShipCOD, Boxleo,
 * ML Ship Africa — same white-label COD platform).
 *
 * Auth is resilient: try key+secret in the query string first; if the carrier
 * answers 401 / "provide a token", transparently do the documented token flow
 * (POST /api/users/apilogin → x-auth-token header) and resend. `source` goes in
 * BOTH the query and the body so either auth mode is satisfied.
 */
async function sendApiCreate(def: ProviderDef, cred: Cred, o: InternalOrder): Promise<SendResult> {
  const total = num(o.totalPrice ?? o.total);
  const country = o.countryCode || o.country || 'GA';
  const items = normalizedItems(o, total).map((it) => ({ name: it.name, sku: it.sku, code: it.code, quantity: it.quantity, price: it.price }));
  const body = {
    orderId: o.id || o.orderId || '',
    source: 'SHEET',
    fullName: o.customerName || o.fullName || '',
    phone: o.phone || '',
    country,
    city: o.cityAddress || o.city || '',
    address: o.cityAddress || o.address || '',
    total,
    storeName: o.storeName || 'Cauri Shop',
    items,
  };
  const base = (() => { try { return new URL(def.endpoint).origin; } catch { return ''; } })();
  const trace: string[] = [];

  // Attempt 1 — query auth (key+secret in URL), as in the carriers' Apps Script.
  let url = `${def.endpoint}?key=${encodeURIComponent(cred.api_key)}&secret=${encodeURIComponent(cred.api_secret)}&source=SHEET`;
  if (def.countryInQuery) url += `&country=${encodeURIComponent(country)}`;
  const resp1 = await fetch(url, { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(body) });
  const text1 = await safeText(resp1);
  trace.push(`query-auth → HTTP ${resp1.status}`);
  const needsToken = resp1.status === 401 || resp1.status === 403
    || /provide a token|access denied|x-auth-token|unauthor/i.test(text1);
  if (!needsToken) return { status: resp1.status, response: text1, viaToken: false, payload: body, trace };

  // Attempt 2 — token flow: apilogin → x-auth-token → resend.
  if (base) {
    const login = await apiLogin(base, cred.api_key, cred.api_secret);
    trace.push(`apilogin (${base}/api/users/apilogin) → HTTP ${login.status}, token=${login.token ? 'yes' : 'no'}`);
    if (login.token) {
      let url2 = def.endpoint;
      if (def.countryInQuery) url2 += `?country=${encodeURIComponent(country)}`;
      const resp2 = await fetch(url2, {
        method: 'POST', headers: jsonHeaders({ 'x-auth-token': login.token }), body: JSON.stringify(body),
      });
      const text2 = await safeText(resp2);
      trace.push(`create+x-auth-token → HTTP ${resp2.status}`);
      return { status: resp2.status, response: text2, viaToken: true, payload: body, trace };
    }
    // Couldn't get a token — surface the apilogin failure (usually bad key/secret).
    return { status: login.status || resp1.status, response: `apilogin failed (HTTP ${login.status}): ${login.raw}`, viaToken: true, payload: body, trace };
  }
  return { status: resp1.status, response: text1, viaToken: false, payload: body, trace };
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
  return { status: resp.status, response: await safeText(resp), payload: body, trace: [`orders-create → HTTP ${resp.status}`] };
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
    const ok = sent.status >= 200 && sent.status < 300;
    await logSync(supabase, { order_id: orderId, provider, seller_tag: sellerTag, outcome: ok ? 'sent' : 'error', http_status: sent.status, response: sent.response, is_test: isTest });
    ok200({
      ok, provider, sellerTag, orderId, httpStatus: sent.status, response: sent.response,
      viaToken: sent.viaToken, trace: sent.trace,
      sent: isTest ? { endpoint: def.endpoint, payload: sent.payload } : undefined,
    });
  } catch (err) {
    await logSync(supabase, { order_id: orderId, provider, seller_tag: sellerTag, outcome: 'error', reason: 'network: ' + String(err), is_test: isTest });
    ok200({ ok: false, provider, sellerTag, orderId, error: String(err) });
  }
}
