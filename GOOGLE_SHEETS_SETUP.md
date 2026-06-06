# Google Sheets order sync — setup

Every order placed on the store is pushed automatically into your Google Sheet,
one row per product. The Apps Script is **header-driven**: it reads your sheet's
header row and writes each value under the matching column — so you can reorder
or rename columns later without touching the script.

Current carrier layout (any order works):

```
ORDER ID | PRODUCT ID | CONSTUMER NAME | PHONE NUMBER | CITY/ADRESSE | Total Price | QUANTITY | STORE NAME | COUNTRY CODE
```

| Column | Where it comes from |
|---|---|
| ORDER ID | auto (order reference) |
| PRODUCT ID | the product's **SKU** field in the admin (set it = carrier product id) |
| CONSTUMER NAME | checkout name |
| PHONE NUMBER | checkout phone |
| CITY/ADRESSE | checkout "Adresse & Ville" field |
| Total Price | total the customer paid for the line (not divided per unit) |
| QUANTITY | number of units |
| STORE NAME | env `VITE_SHEET_STORE_NAME` |
| COUNTRY CODE | env `VITE_SHEET_COUNTRY_CODE` (the code from the carrier's *settings*, e.g. `CI`) |

---

## Step 1 — Put the script in your sheet (or update it)
1. Open the sheet → **Extensions → Apps Script**.
2. Delete everything, paste the full contents of
   [`google-apps-script/Code.gs`](google-apps-script/Code.gs), **Save** 💾.
   - (If you set it up before, just replace the old code with this new version.)

## Step 2 — (Re)deploy as a Web App
1. **Deploy → Manage deployments** (or **New deployment**) → type **Web app**.
2. **Execute as: Me** · **Who has access: Anyone**.
3. **Deploy**, authorize, and **copy the `/exec` URL**.
   - Check: open that URL in a browser → `{"ok":true,"status":"ready"}`.

> If you already had a deployment, edit it and pick **New version** so the new
> code goes live (the `/exec` URL stays the same).

## Step 3 — Set the env vars in Vercel, then redeploy
**Vercel → Project → Settings → Environment Variables** (Production):

| Variable | Value |
|---|---|
| `VITE_SHEET_WEBHOOK_URL` | the `/exec` URL |
| `VITE_SHEET_STORE_NAME` | your store name (the STORE NAME column) |
| `VITE_SHEET_COUNTRY_CODE` | the carrier country code, e.g. `CI` |

Then **Redeploy** (env vars are baked in at build time, so a redeploy is
required after changing them) and hard-refresh the site (Ctrl+Shift+R).

## Step 4 — Set each product's SKU
Admin → Products → edit product → **SKU** = the carrier PRODUCT ID. Without it,
the PRODUCT ID column comes out empty.

✅ Place a test order → a new row appears with the correct columns.
