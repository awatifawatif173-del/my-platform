# Shipping integration — COD Network ("COD in Africa")

When a customer places an order, it is forwarded **automatically** to COD
Network, who handle confirmation + delivery. The storefront is untouched
(no speed impact): forwarding happens server-side in
`api/shipping/forward.ts`, out of the checkout path.

```
Customer places order ──▶ Supabase `orders` row
                               │
                               ├─(A) Supabase Webhook  ─┐   (recommended, robust)
                               └─(B) client ping        ├─▶ /api/shipping/forward
                                                        │      • builds COD payload
   Admin "Envoyer au transporteur" (manual / retry) ───┘      • POST api.cod.network
                                                              • saves status + ref
```
Triggers (A) and (B) are **deduplicated** server-side (atomic claim), so an
order is never sent twice. Failures are saved on the order
(`shipping_status='failed'` + `shipping_error`) and are retryable from the
admin — nothing is ever silently dropped.

---

## One-time setup

### 1. Run the database migration
Supabase → SQL editor → paste & run **`db/migrations/0001_orders_shipping.sql`**.
(Adds `address` + `shipping_*` columns. Safe + idempotent.)

### 2. Add the carrier credentials in Vercel
Vercel → Project → Settings → Environment Variables (Production). See
`.env.example` for the full list. Minimum:

| Variable | Value |
|---|---|
| `COD_API_KEY` | your COD Network API key |
| `COD_API_SECRET` | your COD Network API secret |
| `SHIPPING_STORE_NAME` | `Cauri Store` |
| `SHIPPING_COUNTRY` | e.g. `GA` (Gabon) |
| `SHIPPING_TIMEZONE` | e.g. `Africa/Libreville` |

> These are **server-only** — never prefix with `VITE_`, so they never reach
> the browser. Redeploy after adding them.

### 3. (Recommended) Create the Supabase webhook
Supabase → Database → Webhooks → **Create**:
- Table `orders`, Events: **Insert**
- Type **HTTP Request**, Method **POST**
- URL: `https://YOUR-DOMAIN/api/shipping/forward`

This is the most reliable automatic trigger. Even without it, the storefront
already pings the endpoint after each order (zero-setup fallback).

### 4. Put the carrier product IDs on your products
Admin → Products → edit a product → **SKU / Référence** = the COD Network
**PRODUCT ID** (e.g. `COD20803`). That is how the carrier knows which product
the order is for. (Already the existing field — nothing new to learn.)

---

## Testing (no real order needed)

`GET https://YOUR-DOMAIN/api/shipping/forward?orderId=<an order id>&dry=1`

Returns the exact JSON that **would** be sent + the target URL + auth mode,
without sending. Use it to eyeball the mapping. Remove `&dry=1` (or use the
admin button) to actually send and see the carrier's raw response.

The pure mapping is unit-tested against the official template:
```
npx tsx src/lib/shipping/codNetwork.test.ts   # 15/15 checks
```

---

## If the first live send fails on auth

The COD Network docs describe a `Authorization: Bearer <token>` token, but
some accounts get a **key + secret** pair. The function supports both — switch
with one env var, no code change:

| `COD_AUTH_MODE` | Sends |
|---|---|
| `bearer` (default) | `Authorization: Bearer <COD_API_TOKEN or COD_API_KEY>` |
| `key_secret` | `X-Api-Key` + `X-Api-Secret` headers |
| `basic` | `Authorization: Basic base64(key:secret)` |
| `token_exchange` | POST key+secret to `COD_AUTH_PATH` → use returned Bearer token |

Run the `?dry=1` test, then a real send; the carrier's response body (returned
by the endpoint and saved to `shipping_error`) tells us exactly which mode +
endpoint they expect. Adjust `COD_AUTH_MODE` / `COD_ORDERS_PATH` and redeploy.
