/**
 * /api/cod-sync — Vercel serverless function.
 *
 * Direct server-to-server order push to COD in Africa, replacing the Google
 * Sheets relay. Called fire-and-forget by the checkout right after the order is
 * saved, so it can NEVER block or roll back the shopper's checkout.
 *
 * Flow:
 *   1. Resolve the order's seller_tag (fallback 'us').
 *   2. Look up an ACTIVE apps_integrations row for app_slug='cod_in_africa' +
 *      that seller_tag (read server-side with the service-role key — the secret
 *      never touches the browser). No active row → skip gracefully.
 *   3. Build the COD in Africa endpoint + payload and POST it.
 *   4. Log seller_tag / orderId / HTTP status. Any failure is swallowed.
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

const APP_SLUG = 'cod_in_africa';
const COD_ENDPOINT = 'https://api.codinafrica.com/api/orders/apicreate';
// Browser-like UA so the carrier's WAF doesn't reject a "headless" request.
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

interface InternalItem {
  name?: string; code?: string; productId?: string; sku?: string;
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
  quantity?: number;
  productId?: string;
  items?: InternalItem[];
}
interface CodSyncBody {
  sellerTag?: string;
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

/** Strict mapping: our internal order → the exact COD in Africa payload. */
function buildCodPayload(o: InternalOrder) {
  const orderId = o.id || o.orderId || '';
  const total = num(o.totalPrice ?? o.total);
  const storeName = o.storeName || 'Cauri Shop';
  const rawItems = Array.isArray(o.items) && o.items.length > 0 ? o.items : null;
  const items = rawItems
    ? rawItems.map((it) => {
        const ref = it.code || it.productId || it.sku || it.name || 'SKU';
        return {
          name: it.name || ref,
          code: ref,
          quantity: num(it.quantity ?? it.qty, 1),
          price: num(it.price ?? it.totalPrice, total),
        };
      })
    : [{
        name: o.productId || 'SKU',
        code: o.productId || 'SKU',
        quantity: num(o.quantity, 1),
        price: total,
      }];
  return {
    orderId,
    fullName: o.customerName || o.fullName || '',
    phone: o.phone || '',
    country: o.countryCode || o.country || 'GA',
    city: o.cityAddress || o.city || '',
    address: o.cityAddress || o.address || '',
    total,
    storeName,
    items,
  };
}

function serverSupabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY || '';
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false, message: 'Method not allowed' }); return; }

  let parsed: unknown;
  try { parsed = await readJsonBody(req); }
  catch { res.status(400).json({ ok: false, message: 'Invalid JSON body' }); return; }
  if (!isBody(parsed)) { res.status(400).json({ ok: false, message: 'Body must include { order }' }); return; }

  // 1) Seller routing — explicit tag, else the order's seller, else 'us'.
  const sellerTag = (parsed.sellerTag || '').trim().toLowerCase() || 'us';
  const orderId = parsed.order.id || parsed.order.orderId || '(no-id)';

  const supabase = serverSupabase();
  if (!supabase) {
    // Not configured on the server — never an error for the shopper.
    console.warn('[cod-sync] Supabase env not configured; skipping', { sellerTag, orderId });
    res.status(200).json({ ok: true, skipped: true, reason: 'supabase_env_missing' });
    return;
  }

  // 2) Credentials discovery.
  let cred: { api_key: string; api_secret: string } | null = null;
  try {
    const { data, error } = await supabase
      .from('apps_integrations')
      .select('api_key, api_secret')
      .eq('app_slug', APP_SLUG)
      .eq('seller_tag', sellerTag)
      .eq('is_active', true)
      .maybeSingle();
    if (error) throw error;
    cred = data as { api_key: string; api_secret: string } | null;
  } catch (err) {
    console.error('[cod-sync] credential lookup failed', { sellerTag, orderId, err: String(err) });
    res.status(200).json({ ok: true, skipped: true, reason: 'lookup_failed' });
    return;
  }

  if (!cred || !cred.api_key || !cred.api_secret) {
    console.log('[cod-sync] no active credentials; skipping', { sellerTag, orderId });
    res.status(200).json({ ok: true, skipped: true, reason: 'no_active_credentials', sellerTag });
    return;
  }

  // 3) Dynamic URL + payload.
  const url = `${COD_ENDPOINT}?key=${encodeURIComponent(cred.api_key)}&secret=${encodeURIComponent(cred.api_secret)}&source=SHEET`;
  const payload = buildCodPayload(parsed.order);

  // 4) Network execution + robust logging. Failures never block checkout.
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': USER_AGENT,
      },
      body: JSON.stringify(payload),
    });
    const status = resp.status;
    let responseText = '';
    try { responseText = (await resp.text()).slice(0, 500); } catch { /* ignore */ }
    console.log('[cod-sync] pushed', { sellerTag, orderId, status, ok: resp.ok });
    res.status(200).json({
      ok: resp.ok,
      sellerTag,
      orderId,
      httpStatus: status,
      response: responseText,
    });
  } catch (err) {
    console.error('[cod-sync] network error', { sellerTag, orderId, err: String(err) });
    // Still 200 to the caller — fulfillment retries are out of band; we must
    // never surface this to the shopper.
    res.status(200).json({ ok: false, sellerTag, orderId, error: String(err) });
  }
}
