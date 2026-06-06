# Orders → Google Sheet → COD in Africa (Codinafrica)

Full automatic pipeline:

```
Customer places order
        │
        ▼
  Store storefront ──POST──▶ Apps Script doPost ──appendRow──▶ Google Sheet
                                                                    │ (row added = change)
                                                                    ▼
                                              Apps Script sendOrder (on-change trigger)
                                                                    │ POST
                                                                    ▼
                                              https://api.codinafrica.com  ✅
```

Both halves live in **one Apps Script** (`google-apps-script/Code.gs`):
- **PART 1** `doPost` — receives orders from the store, appends a row.
- **PART 2** `sendOrder` — the carrier's official code; on every change it sends
  the new row to Codinafrica.

The sheet columns must stay in this order (Codinafrica reads them by position):

```
ORDER ID | PRODUCT ID | CONSTUMER NAME | PHONE NUMBER | CITY/ADRESSE | Total Price | QUANTITY | STORE NAME | COUNTRY CODE
```

| Column | Source |
|---|---|
| ORDER ID, PRODUCT ID(=SKU), CONSTUMER NAME, PHONE, CITY/ADRESSE, Total Price, QUANTITY | auto from the order |
| STORE NAME | env `VITE_SHEET_STORE_NAME` |
| COUNTRY CODE | auto from the phone prefix, else env `VITE_SHEET_COUNTRY_CODE` |

---

## Step 1 — Paste the script
Sheet → **Extensions → Apps Script → Code.gs**. Delete everything, paste the
whole [`google-apps-script/Code.gs`](google-apps-script/Code.gs), **Save**.

## Step 2 — Put your carrier key/secret (PART 2)
In the pasted code, in the `UrlFetchApp.fetch(...)` URL, replace:
- `YOUR_API_KEY` → your Codinafrica **key**
- `YOUR_API_SECRET` → your Codinafrica **secret**

(These stay inside your Google Apps Script — never in the website code.) Save.

## Step 3 — Deploy the Web App (Store → Sheet)
**Deploy → New deployment → Web app** · **Execute as: Me** · **Who has access:
Anyone** → Deploy → copy the **`/exec`** URL.
- Check: open it in a browser → `{"ok":true,"status":"ready"}`.

## Step 4 — Create the trigger (Sheet → Codinafrica)
Apps Script → **Triggers** (⏰ left sidebar) → **Add Trigger**:
- Function: **sendOrder**
- Event source: **From spreadsheet**
- Event type: **On change**
- Failure notification: daily → **Save** (authorize when asked).

## Step 5 — Vercel env, then redeploy
**Vercel → Settings → Environment Variables** (Production):

| Variable | Value |
|---|---|
| `VITE_SHEET_WEBHOOK_URL` | the `/exec` URL from Step 3 |
| `VITE_SHEET_STORE_NAME` | your store name |
| `VITE_SHEET_COUNTRY_CODE` | default country (e.g. `CI`) for local phone numbers |

**Redeploy** + hard-refresh (Ctrl+Shift+R).

## Step 6 — Product SKUs
Admin → Products → set each product's **SKU** = the carrier PRODUCT ID.

---

✅ Place a test order → a row appears in the sheet → Codinafrica receives the
order. Check Apps Script → **Executions** to see `sendOrder` runs and the API
response.
