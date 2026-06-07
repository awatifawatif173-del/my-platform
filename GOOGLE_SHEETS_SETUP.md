# Orders → Google Sheet → COD in Africa (Codinafrica)

Fully automatic, **one mechanism**, no trigger:

```
Customer order → Store → Apps Script doPost → for each line, by `seller`:
                                              (1) append row to the seller's TAB
                                              (2) POST it to that seller's Codinafrica account
```

`doPost` does BOTH in the same run. We do NOT use an "on change" trigger
anymore — `appendRow` is often reported by Google as "OTHER", so the old
trigger silently skipped orders. Forwarding directly from `doPost` is reliable.

**Per-seller routing.** The storefront sends `{ "rows": [ {…, "seller": "us|hamza"} ] }`.
Each row's `seller` decides which **tab** it lands in (`Seller us` / `Seller hamza`)
and which **Codinafrica account** (key/secret) it is forwarded to. Unknown/missing
seller falls back to `us`.

Each tab's columns (Codinafrica reads them by position — keep this order):

```
ORDER ID | PRODUCT ID | CONSTUMER NAME | PHONE NUMBER | CITY/ADRESSE | Total Price | QUANTITY | STORE NAME | COUNTRY CODE
```

---

## What you do — easy steps

### 1) Put the script in the sheet
- Sheet → **Extensions → Apps Script**.
- **Delete everything** in `Code.gs`, paste the whole
  [`google-apps-script/Code.gs`](google-apps-script/Code.gs).

### 2) Set your carrier key/secret — one per seller
- At the top of the code, in the `SELLERS` object, fill the `url` for each
  seller with its own Codinafrica **key** + **secret**:
  - `us` → `Seller us` tab + the `us` account
  - `hamza` → `Seller hamza` tab + the `hamza` account
- Make sure the spreadsheet has two tabs named exactly **`Seller us`** and
  **`Seller hamza`** (the script also creates/seeds them if missing).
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
**First run BOTH migrations once in the Supabase SQL editor** (order matters
only in that both must exist before saving):
- `db/migrations/0002_products_country.sql` → adds the `country` column
- `db/migrations/0003_products_seller.sql` → adds the `seller` column (default `us`)

> ⚠️ The product-save code degrades gracefully: if a column doesn't exist yet it
> is **silently stripped** so saving never hard-fails. The flip side is that any
> product **saved before** its migration was applied has **no** country/seller
> stored (it reads back as `''` / `us`). After running the migrations, **re-open
> each product and click Save again** so the values actually persist.

Then, Admin → Products → edit each product:
- **SKU** = the carrier PRODUCT ID.
- **🌍 Marché (pays de vente)** = the country. That country's code becomes the
  order's **COUNTRY CODE** in the sheet — no longer guessed from the phone.
- **🧾 Compte Vendeur** = the Codinafrica account that fulfils the order
  (`us` or `hamza`, default `us`). It routes the order to that seller's **tab**
  and **Codinafrica account**, and is forwarded in the payload as `seller`.

Priority for COUNTRY CODE: the product's Market → the phone prefix →
`VITE_SHEET_COUNTRY_CODE` (default).

**Optional SELLER column:** to also display the seller inside a tab, append a
column named **`SELLER`** (or `VENDEUR`) at the **end** of the row (after
COUNTRY CODE). The script fills it automatically and the position-based columns
above stay intact, so Codinafrica forwarding is unaffected.

---

## How to check it works
Place a test order, then:
1. A new row appears in the sheet.
2. Apps Script → **Executions** shows a `doPost` run with the Codinafrica
   response logged.

If forwarding fails, the **Executions** log shows the exact error — send it to
me and I'll fix it.
