# Orders → Google Sheet → COD in Africa (Codinafrica)

Fully automatic, **one mechanism**, no trigger:

```
Customer order → Store → Apps Script doPost → (1) append row to the Sheet
                                              (2) POST the order to Codinafrica
```

`doPost` does BOTH in the same run. We do NOT use an "on change" trigger
anymore — `appendRow` is often reported by Google as "OTHER", so the old
trigger silently skipped orders. Forwarding directly from `doPost` is reliable.

The sheet columns (Codinafrica reads them by position — keep this order):

```
ORDER ID | PRODUCT ID | CONSTUMER NAME | PHONE NUMBER | CITY/ADRESSE | Total Price | QUANTITY | STORE NAME | COUNTRY CODE
```

---

## What you do — easy steps

### 1) Put the script in the sheet
- Sheet → **Extensions → Apps Script**.
- **Delete everything** in `Code.gs`, paste the whole
  [`google-apps-script/Code.gs`](google-apps-script/Code.gs).

### 2) Set your carrier key/secret
- At the very top of the code, fill:
  - `var COD_KEY = '...'` → your Codinafrica **key**
  - `var COD_SECRET = '...'` → your Codinafrica **secret**
- **Save** (💾).

### 3) Test the carrier link right away (no order needed)
- In the function dropdown (top toolbar) choose **`testForward`** → **Run**.
- Authorize when asked. Then left menu → **Executions**: you should see the
  Codinafrica HTTP response (e.g. `HTTP 200 …`). If it's an error, copy it to me.

### 4) Deploy the Web App (Store → Sheet)
- **Deploy → New deployment** (or Manage deployments → edit → **New version**) →
  type **Web app** · **Execute as: Me** · **Who has access: Anyone** → Deploy.
- Copy the **`/exec`** URL.

### 5) Delete the old trigger (if you made one)
- Left menu → **Triggers** (⏰) → delete any `sendOrder` / on-change trigger.
  It's not needed (and could double-send). doPost handles everything.

### 6) Vercel env, then redeploy the site
| Variable | Value |
|---|---|
| `VITE_SHEET_WEBHOOK_URL` | the `/exec` URL from step 4 |
| `VITE_SHEET_STORE_NAME` | your store name |
| `VITE_SHEET_COUNTRY_CODE` | default country, e.g. `CI` |

Then **Redeploy** + hard refresh (Ctrl+Shift+R).

### 7) Per-product SKU + Market (country) + Seller account
First run the migrations `db/migrations/0002_products_country.sql` and
`db/migrations/0003_products_seller.sql` once in the Supabase SQL editor.
Then, Admin → Products → edit each product:
- **SKU** = the carrier PRODUCT ID.
- **🌍 Marché (pays de vente)** = the country. That country's code becomes the
  order's **COUNTRY CODE** in the sheet — no longer guessed from the phone.
- **🧾 Compte Vendeur** = the Codinafrica account that fulfils the order
  (`us` or `hamza`, default `us`). It is forwarded in the order payload as
  `seller`.

Priority for COUNTRY CODE: the product's Market → the phone prefix →
`VITE_SHEET_COUNTRY_CODE` (default).

**Optional SELLER column:** to see the seller in the sheet, append a column
named **`SELLER`** (or `VENDEUR`) at the **end** of the row (after COUNTRY CODE).
The script fills it automatically and the position-based columns above stay
intact, so Codinafrica forwarding is unaffected.

---

## How to check it works
Place a test order, then:
1. A new row appears in the sheet.
2. Apps Script → **Executions** shows a `doPost` run with the Codinafrica
   response logged.

If forwarding fails, the **Executions** log shows the exact error — send it to
me and I'll fix it.
