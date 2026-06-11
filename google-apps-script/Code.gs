/**
 * Cauri Shop → Google Sheet (per-seller tabs) → COD in Africa (Codinafrica).
 *
 * The storefront posts a JSON payload shaped EXACTLY as:
 *   { "rows": [ { orderId, date, productId, customerName, phone, cityAddress,
 *                 totalPrice, quantity, storeName, countryCode, seller }, ... ] }
 * (see src/lib/sheetSync.ts → buildSheetRows / syncOrderToSheet). Each row is
 * ONE order line and carries a `seller` field ("us" | "hamza") that decides:
 *   • which sheet TAB the row is written to  → "Seller us" / "Seller hamza"
 *   • which Codinafrica account the order is forwarded to (key/secret/url)
 *
 * doPost() does EVERYTHING in one execution: append the row to the seller's tab
 * AND forward it to that seller's Codinafrica account. No spreadsheet trigger.
 *
 * SETUP (see GOOGLE_SHEETS_SETUP.md):
 *   1) Paste this whole file. Fill key/secret for each seller in SELLERS below.
 *   2) The spreadsheet should have two tabs named exactly "Seller us" and
 *      "Seller hamza" (the script also creates+seeds them if missing).
 *   3) Deploy → New deployment → Web app (Execute as: Me · Access: Anyone).
 *      Copy the /exec URL → VITE_SHEET_WEBHOOK_URL on Vercel → redeploy site.
 *
 * Each tab's columns (Codinafrica-compatible — keep this order):
 *   ORDER ID | PRODUCT ID | CONSTUMER NAME | PHONE NUMBER | CITY/ADRESSE |
 *   Total Price | QUANTITY | STORE NAME | COUNTRY CODE   [| SELLER (optional)]
 */

// ⚙️ One Codinafrica account per seller. Fill in the key/secret from the carrier.
var SELLERS = {
  'us': {
    tab: 'Seller us',
    url: 'https://api.codinafrica.com/api/orders/apicreate'
       + '?key=PUT_US_KEY_HERE&secret=PUT_US_SECRET_HERE&source=SHEET'
  },
  'hamza': {
    tab: 'Seller hamza',
    url: 'https://api.codinafrica.com/api/orders/apicreate'
       + '?key=PUT_HAMZA_KEY_HERE&secret=PUT_HAMZA_SECRET_HERE&source=SHEET'
  }
};

// Seller used when a row has no (or an unrecognised) seller value.
var DEFAULT_SELLER = 'us';

// Used only to seed headers when a tab is empty / freshly created.
var DEFAULT_HEADERS = [
  'ORDER ID', 'PRODUCT ID', 'CONSTUMER NAME', 'PHONE NUMBER', 'CITY/ADRESSE',
  'Total Price', 'QUANTITY', 'STORE NAME', 'COUNTRY CODE'
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // serialize concurrent orders

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    // The storefront sends { rows: [...] }. Stay backward-compatible with a
    // single flat order object too.
    var rows = body.rows || (body.orderId ? [body] : []);

    var results = [];
    rows.forEach(function (d) {
      var key = String(d && d.seller != null ? d.seller : DEFAULT_SELLER)
                  .toLowerCase().trim();
      var cfg = SELLERS[key] || SELLERS[DEFAULT_SELLER];

      // Write to the seller's own tab, using that tab's own header row.
      var sheet = getOrCreateSheet(ss, cfg.tab);
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var rowArr = headers.map(function (h) { return valueForHeader(h, d); });
      sheet.appendRow(rowArr);

      // Forward to that seller's Codinafrica account immediately.
      results.push(forwardToCodinafrica(d, cfg.url, cfg.tab));
    });

    return json({ ok: true, added: rows.length, results: results });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// Open the /exec URL in a browser to confirm the Web App is live.
function doGet() {
  return json({ ok: true, status: 'ready' });
}

/** Get a tab by name (case/space-insensitive); create + seed headers if missing. */
function getOrCreateSheet(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    var target = normName(name);
    var all = ss.getSheets();
    for (var i = 0; i < all.length; i++) {
      if (normName(all[i].getName()) === target) { sheet = all[i]; break; }
    }
  }
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.appendRow(DEFAULT_HEADERS);
  return sheet;
}

function normName(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }

/**
 * Forward ONE order line to the seller's Codinafrica account. Built from the
 * canonical row OBJECT (not array positions), so an extra or re-ordered sheet
 * column can never shift the carrier mapping.
 */
function forwardToCodinafrica(d, url, tab) {
  var data = {
    'orderId':   d.orderId,
    'fullName':  d.customerName,
    'phone':     d.phone,
    'country':   d.countryCode,
    'city':      d.cityAddress,
    'address':   d.cityAddress,
    'total':     d.totalPrice,
    'storeName': d.storeName,
    'items': [{
      'name':     d.productId,
      'code':     d.productId,
      'quantity': d.quantity,
      'price':    d.totalPrice
    }]
  };

  var options = {
    'method': 'post',
    'contentType': 'application/json',
    'payload': JSON.stringify(data),
    'muteHttpExceptions': true,
    'headers': {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/113.0.0.0 Safari/537.36'
    }
  };

  try {
    var resp = UrlFetchApp.fetch(url, options);
    Logger.log('[' + tab + '] Order ' + data.orderId + ' → HTTP '
      + resp.getResponseCode() + ' ' + resp.getContentText());
    return { tab: tab, orderId: data.orderId, status: resp.getResponseCode(), body: resp.getContentText() };
  } catch (error) {
    Logger.log('[' + tab + '] Failed ' + data.orderId + ': ' + error);
    return { tab: tab, orderId: data.orderId, error: String(error) };
  }
}

/**
 * Legacy on-change trigger target — no longer used (doPost forwards directly).
 * Kept as a harmless no-op so any leftover "on change" trigger does NOT error.
 */
function sendOrder(e) { /* intentionally does nothing now */ }

/**
 * TEST both carrier accounts without placing a real order.
 * In the editor: pick `testForward` → Run, then open "Executions" to see each
 * Codinafrica HTTP response (one per seller).
 */
function testForward() {
  ['us', 'hamza'].forEach(function (key) {
    var cfg = SELLERS[key];
    var sample = {
      orderId: 'TEST-' + key.toUpperCase(),
      productId: 'SKU123',
      customerName: 'Test Client',
      phone: '+241 060000000',
      cityAddress: 'Libreville - Libreville',
      totalPrice: 21600,
      quantity: 1,
      storeName: 'Cauri Shop',
      countryCode: 'GA',
      seller: key
    };
    Logger.log(JSON.stringify(forwardToCodinafrica(sample, cfg.url, cfg.tab)));
  });
}

/** Map a sheet header to the right value from the incoming row object. */
function valueForHeader(header, d) {
  var k = String(header).toUpperCase().replace(/[^A-Z]/g, ''); // normalize
  if (k.indexOf('ORDER') === 0 || k === 'REF' || k === 'REFERENCE') return blank(d.orderId);
  if (k.indexOf('PRODUCT') === 0 || k === 'SKU' || k === 'PRODUCTID') return blank(d.productId);
  if (k.indexOf('CONSTUMER') === 0 || k.indexOf('CUSTOMER') === 0 || k === 'NAME' || k === 'CLIENT' || k === 'NOM') return blank(d.customerName);
  if (k.indexOf('PHONE') === 0 || k === 'TEL' || k === 'TELEPHONE' || k === 'GSM') return blank(d.phone);
  if (k.indexOf('TOTAL') >= 0 || k.indexOf('PRICE') >= 0 || k.indexOf('PRIX') >= 0 || k.indexOf('MONTANT') >= 0) return num(d.totalPrice);
  if (k.indexOf('QUANT') === 0 || k === 'QTE' || k === 'QTY') return num(d.quantity);
  if (k.indexOf('STORE') >= 0 || k.indexOf('BOUTIQUE') >= 0 || k.indexOf('MAGASIN') >= 0) return blank(d.storeName);
  if (k.indexOf('COUNTRY') >= 0 || k.indexOf('PAYS') >= 0) return blank(d.countryCode);
  // Optional SELLER / VENDEUR column (the routing account; appended at the end).
  if (k.indexOf('SELLER') >= 0 || k.indexOf('VENDEUR') >= 0) return blank(d.seller);
  // Optional variant columns — add "COLOR" (or "COULEUR") and "SIZE" (or
  // "TAILLE") headers to a tab to capture the chosen variant per order line.
  if (k.indexOf('COLOR') >= 0 || k.indexOf('COULEUR') >= 0) return blank(d.color);
  if (k.indexOf('SIZE') >= 0 || k.indexOf('TAILLE') >= 0 || k.indexOf('POINTURE') >= 0) return blank(d.size);
  // Optional CURRENCY column — ISO 4217 of the market the order belongs to.
  if (k === 'CURRENCY' || k === 'CURRENCYCODE' || k === 'DEVISE') return blank(d.currency);
  if (k.indexOf('CITY') >= 0 || k.indexOf('ADRESSE') >= 0 || k.indexOf('ADDRESS') >= 0 || k.indexOf('VILLE') >= 0) return blank(d.cityAddress);
  if (k.indexOf('DATE') >= 0) return blank(d.date);
  return '';
}

function blank(v) { return v == null ? '' : v; }
function num(v) { return v == null ? '' : v; }

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
