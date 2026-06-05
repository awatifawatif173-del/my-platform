/**
 * COD Network ("COD in Africa") order forwarder — Vercel Serverless Function.
 *
 * Runs ONLY on the server. The carrier credentials live in environment
 * variables and never touch the browser bundle or git. The storefront stays
 * untouched: a new order is forwarded here out-of-band (Supabase webhook, or a
 * non-blocking client ping after checkout, or the admin "Renvoyer" button).
 *
 * Trigger ▸ POST /api/shipping/forward        body: { "orderId": "CAURI-…" }
 *         ▸ POST /api/shipping/forward        Supabase webhook payload { record:{ id } }
 *         ▸ GET  /api/shipping/forward?orderId=CAURI-…&dry=1   (build payload, don't send)
 *
 * Failures are never silent: the order row is marked shipping_status='failed'
 * with the error, visible + retryable in the admin. Idempotent: an atomic
 * "claim" prevents the webhook + client ping from double-sending.
 *
 * ── Configuration (Vercel env) ──────────────────────────────────────────────
 *   COD_API_KEY, COD_API_SECRET           (required) carrier credentials
 *   COD_API_BASE      default https://api.cod.network/v1
 *   COD_ORDERS_PATH   default /orders
 *   COD_AUTH_MODE     default bearer  | key_secret | basic | token_exchange
 *   COD_AUTH_PATH     default /auth/token   (only for token_exchange)
 *   COD_API_TOKEN     optional explicit Bearer token (else COD_API_KEY is used)
 *   SHIPPING_STORE_NAME   default "Cauri Store"   → STORE
 *   SHIPPING_COUNTRY      optional ISO-2 (e.g. GA) → customer_country
 *   SHIPPING_TIMEZONE     default Africa/Libreville → DATE column
 *   SHIPPING_FORWARD_TOKEN  optional; required only to re-send an already-sent order
 *   SUPABASE_SERVICE_ROLE_KEY  optional; falls back to VITE_SUPABASE_ANON_KEY
 *   VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY  (already configured for the app)
 * ────────────────────────────────────────────────────────────────────────────
 */
import { createClient } from '@supabase/supabase-js';
import { buildCodOrderPayload, perUnitPrice, type CodLineItem } from '../../src/lib/shipping/codNetwork';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.VITE_SUPABASE_ANON_KEY ?? '';

const COD_API_BASE = (process.env.COD_API_BASE ?? 'https://api.cod.network/v1').replace(/\/$/, '');
const COD_ORDERS_PATH = process.env.COD_ORDERS_PATH ?? '/orders';
const COD_AUTH_PATH = process.env.COD_AUTH_PATH ?? '/auth/token';
const COD_AUTH_MODE = (process.env.COD_AUTH_MODE ?? 'bearer').toLowerCase();
const COD_API_KEY = process.env.COD_API_KEY ?? '';
const COD_API_SECRET = process.env.COD_API_SECRET ?? '';
const COD_API_TOKEN = process.env.COD_API_TOKEN ?? COD_API_KEY;

const STORE_NAME = process.env.SHIPPING_STORE_NAME ?? 'Cauri Store';
const STORE_COUNTRY = process.env.SHIPPING_COUNTRY ?? '';
const STORE_TZ = process.env.SHIPPING_TIMEZONE ?? 'Africa/Libreville';
const FORWARD_TOKEN = process.env.SHIPPING_FORWARD_TOKEN ?? '';

interface OrderRow {
  id: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  market: string;
  address: string | null;
  total: number;
  shipping_status: string | null;
  items: { name: string; qty: number; sku?: string; productId?: string; unit?: number }[];
}

function db() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
}

/** Build the carrier auth headers according to COD_AUTH_MODE. */
async function authHeaders(): Promise<Record<string, string>> {
  switch (COD_AUTH_MODE) {
    case 'key_secret':
      return { 'X-Api-Key': COD_API_KEY, 'X-Api-Secret': COD_API_SECRET };
    case 'basic':
      return { Authorization: `Basic ${Buffer.from(`${COD_API_KEY}:${COD_API_SECRET}`).toString('base64')}` };
    case 'token_exchange': {
      const r = await fetch(`${COD_API_BASE}${COD_AUTH_PATH}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: COD_API_KEY, key: COD_API_KEY, api_secret: COD_API_SECRET, secret: COD_API_SECRET }),
      });
      const j: any = await r.json().catch(() => ({}));
      const token = j.access_token ?? j.token ?? j.data?.access_token ?? j.data?.token;
      if (!token) throw new Error(`token_exchange failed: ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
      return { Authorization: `Bearer ${token}` };
    }
    case 'bearer':
    default:
      return { Authorization: `Bearer ${COD_API_TOKEN}` };
  }
}

/** Map a stored order to the normalized carrier input. Throws on missing SKU. */
async function toCodItems(order: OrderRow): Promise<CodLineItem[]> {
  const totalQty = order.items.reduce((s, it) => s + (Number(it.qty) || 0), 0) || 1;
  // Resolve any missing SKUs from the products table by productId.
  const needLookup = order.items.filter((it) => !it.sku && it.productId).map((it) => it.productId!) as string[];
  const skuById = new Map<string, string>();
  if (needLookup.length > 0) {
    const { data } = await db().from('products').select('id, sku').in('id', needLookup);
    for (const p of (data ?? []) as { id: string; sku: string }[]) skuById.set(p.id, p.sku);
  }

  const missing: string[] = [];
  const items = order.items.map((it) => {
    const sku = (it.sku || (it.productId ? skuById.get(it.productId) : '') || '').trim();
    if (!sku) missing.push(it.name);
    const qty = Math.max(1, Math.round(Number(it.qty) || 1));
    // Prefer the per-unit price persisted at checkout; else split the order total.
    const unitPrice = it.unit != null ? Number(it.unit) : perUnitPrice(order.total, totalQty);
    return { name: it.name, sku, unitPrice, quantity: qty };
  });

  if (missing.length > 0) {
    throw new Error(`Missing carrier SKU (COD product ID) for: ${missing.join(', ')}. Set it on the product page.`);
  }
  return items;
}

export default async function handler(req: any, res: any) {
  try {
    const q = req.query ?? {};
    const body = typeof req.body === 'string' ? safeJson(req.body) : (req.body ?? {});
    const orderId: string = body.orderId ?? body.record?.id ?? q.orderId ?? '';
    const dry = q.dry === '1' || q.dry === 'true' || body.dry === true;
    const force = q.force === '1' || body.force === true;

    if (!SUPABASE_URL || !SUPABASE_KEY) return res.status(500).json({ ok: false, error: 'Supabase env not configured' });
    if (!orderId) return res.status(400).json({ ok: false, error: 'orderId required' });

    const supabase = db();
    const { data: order, error } = await supabase.from('orders').select('*').eq('id', orderId).maybeSingle();
    if (error) return res.status(500).json({ ok: false, error: `db read: ${error.message}` });
    if (!order) return res.status(404).json({ ok: false, error: 'order not found' });

    const row = order as OrderRow;

    // Idempotency: never re-send an order already accepted by the carrier
    // (unless an explicit, token-protected force).
    if (row.shipping_status === 'sent' && !force) {
      return res.status(200).json({ ok: true, alreadySent: true });
    }
    if (force && FORWARD_TOKEN && req.headers['x-shipping-token'] !== FORWARD_TOKEN) {
      return res.status(403).json({ ok: false, error: 'force requires x-shipping-token' });
    }

    let items: CodLineItem[];
    try {
      items = await toCodItems(row);
    } catch (e: any) {
      await supabase.from('orders').update({ shipping_status: 'failed', shipping_error: String(e?.message ?? e) }).eq('id', orderId);
      return res.status(422).json({ ok: false, stage: 'mapping', error: String(e?.message ?? e) });
    }

    const payload = buildCodOrderPayload({
      reference: row.id,
      isoDate: row.created_at,
      timeZone: STORE_TZ,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      address: row.address || row.market,
      city: row.market,
      country: STORE_COUNTRY || undefined,
      store: STORE_NAME,
      items,
    });

    // The product-identifier field name can differ between COD integrations
    // (developer docs use `sku`; the dashboard/app calls it `code`). Default
    // `sku`; override with COD_PRODUCT_ID_FIELD=code (or product_id) if needed.
    const pidField = process.env.COD_PRODUCT_ID_FIELD ?? 'sku';
    const outPayload: Record<string, unknown> = pidField === 'sku'
      ? payload
      : { ...payload, products: payload.products.map(({ sku, ...rest }) => ({ ...rest, [pidField]: sku })) };

    if (dry) return res.status(200).json({ ok: true, dry: true, payload: outPayload, target: `${COD_API_BASE}${COD_ORDERS_PATH}`, authMode: COD_AUTH_MODE });

    // Atomic claim so the webhook + client ping can't double-send.
    if (!force) {
      const { data: claimed, error: claimErr } = await supabase
        .from('orders')
        .update({ shipping_status: 'queued' })
        .eq('id', orderId)
        .is('shipping_status', null)
        .select('id');
      if (claimErr) {
        return res.status(500).json({ ok: false, stage: 'claim', error: `${claimErr.message} — run db/migrations/0001_orders_shipping.sql` });
      }
      if (row.shipping_status == null && (!claimed || claimed.length === 0)) {
        return res.status(200).json({ ok: true, claimedByAnother: true });
      }
    }

    let headers: Record<string, string>;
    try {
      headers = await authHeaders();
    } catch (e: any) {
      await supabase.from('orders').update({ shipping_status: 'failed', shipping_error: String(e.message ?? e) }).eq('id', orderId);
      return res.status(502).json({ ok: false, stage: 'auth', error: String(e.message ?? e) });
    }

    const carrierRes = await fetch(`${COD_API_BASE}${COD_ORDERS_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
      body: JSON.stringify(outPayload),
    });
    const text = await carrierRes.text();
    const json = safeJson(text);

    if (!carrierRes.ok) {
      const errMsg = `${carrierRes.status}: ${text.slice(0, 500)}`;
      await supabase.from('orders').update({ shipping_status: 'failed', shipping_error: errMsg }).eq('id', orderId);
      return res.status(502).json({ ok: false, stage: 'carrier', status: carrierRes.status, response: json ?? text });
    }

    const ref = json?.id ?? json?.order_id ?? json?.reference ?? json?.data?.id ?? json?.tracking ?? null;
    await supabase
      .from('orders')
      .update({ shipping_status: 'sent', shipping_ref: ref ? String(ref) : null, shipping_error: null, shipping_sent_at: new Date().toISOString() })
      .eq('id', orderId);

    return res.status(200).json({ ok: true, ref, response: json ?? text });
  } catch (e: any) {
    return res.status(500).json({ ok: false, error: String(e?.message ?? e) });
  }
}

function safeJson(s: string): any {
  try { return JSON.parse(s); } catch { return null; }
}
