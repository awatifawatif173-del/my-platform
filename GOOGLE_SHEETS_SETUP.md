# Google Sheets order sync — setup (one time, ~3 minutes)

Every order placed on the store is pushed automatically into your Google Sheet,
one row per product, in your exact column order:

```
ORDER ID | DATE | PRODUCT ID | CONSTUMER NAME | PHONE NUMBER | ADRESSE | CITY | UNIT PRICE | QUANTITY | STORE
```

`PRODUCT ID` comes from each product's **SKU** field in the admin (set it to the
COD/carrier product id, e.g. `COD20803`). `UNIT PRICE` is the per-single-unit
price with no separators. The push is **decoupled from order saving** — if the
sheet is ever unreachable, orders still save normally in the admin.

---

## Step 1 — Add the Apps Script to your sheet
1. Open the sheet: <https://docs.google.com/spreadsheets/d/15sMXCqykT9uUlEfB4ndi53zk5P7DnkjJIfUuepmVSqY/edit>
2. Menu **Extensions → Apps Script**.
3. Delete any boilerplate, then paste the entire contents of
   [`google-apps-script/Code.gs`](google-apps-script/Code.gs). Save (💾).

## Step 2 — Deploy as a Web App
1. Top right: **Deploy → New deployment**.
2. **Select type → Web app**.
3. Set:
   - **Execute as:** *Me*
   - **Who has access:** *Anyone*
4. **Deploy**, authorize when prompted, and **copy the Web app URL** — it ends
   with `/exec`, e.g. `https://script.google.com/macros/s/AKfy…/exec`.
   - (Quick check: open that URL in a browser → `{"ok":true,"status":"ready"}`.)

## Step 3 — Tell the store about it
In **Vercel → Project → Settings → Environment Variables** (Production), add:

| Variable | Value |
|---|---|
| `VITE_SHEET_WEBHOOK_URL` | the `/exec` URL from step 2 |
| `VITE_SHEET_STORE_NAME` | `Cauri Store` (the value for the STORE column) |

Then **Redeploy**. Done — place a test order and watch a new row appear.

> Note: `VITE_` variables are baked into the public site, so the `/exec` URL is
> visible to anyone who inspects the page. Your sheet is already shared
> publicly, so this matches your current setup. If you later want it private,
> we can move the call behind a small server endpoint with a secret.
