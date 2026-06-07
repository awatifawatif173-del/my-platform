/**
 * Cauri Shop → Google Sheet → COD in Africa (Codinafrica) — ONE Web App.
 *
 * doPost() does EVERYTHING: it appends the order row to the sheet AND forwards
 * it to the Codinafrica API in the SAME execution. No spreadsheet trigger is
 * needed — this avoids the appendRow / changeType pitfall (appendRow is often
 * reported as "OTHER", so the old on-change `sendOrder` skipped it).
 *
 * SETUP (see GOOGLE_SHEETS_SETUP.md):
 *   1) Paste this whole file. Set COD_KEY / COD_SECRET just below. Save.
 *   2) Deploy → New deployment → Web app (Execute as: Me · Access: Anyone).
 *      Copy the /exec URL → VITE_SHEET_WEBHOOK_URL on Vercel → redeploy site.
 *   3) If you created an "on change / sendOrder" trigger earlier, DELETE it
 *      (Triggers ⏰ → trash). It is not needed anymore.
 *
 * Sheet columns must stay in this order (Codinafrica reads them by position):
 *   [0]ORDER ID [1]PRODUCT ID [2]CONSTUMER NAME [3]PHONE NUMBER
 *   [4]CITY/ADRESSE [5]Total Price [6]QUANTITY [7]STORE NAME [8]COUNTRY CODE
 */

// ⚙️ Put your Codinafrica credentials here (from the carrier):
var COD_KEY = 'PUT_YOUR_KEY_HERE';
var COD_SECRET = 'PUT_YOUR_SECRET_HERE';

// Used only to seed headers if the sheet is completely empty.
var DEFAULT_HEADERS = [
  'ORDER ID', 'PRODUCT ID', 'CONSTUMER NAME', 'PHONE NUMBER', 'CITY/ADRESSE',
  'Total Price', 'QUANTITY', 'STORE NAME', 'COUNTRY CODE'
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // serialize concurrent orders

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(DEFAULT_HEADERS);

    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var rows = body.rows || (body.orderId ? [body] : []);

    var forwarded = [];
    rows.forEach(function (d) {
      var rowArr = headers.map(function (h) { return valueForHeader(h, d); });
      sheet.appendRow(rowArr);
      forwarded.push(forwardToCodinafrica(rowArr)); // send to carrier immediately
    });

    return json({ ok: true, added: rows.length, forwarded: forwarded });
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

/**
 * Forward one row (array, in sheet column order) to the Codinafrica API.
 * Same mapping the carrier specified: lastRow[0..8].
 */
function forwardToCodinafrica(r) {
  var data = {
    'orderId':   r[0],            /* Order id */
    'fullName':  r[2],            /* customer name */
    'phone':     r[3],            /* customer phone */
    'country':   r[8],            /* country code */
    'city':      r[4],
    'address':   r[4],
    'total':     r[5],            /* total price */
    'storeName': r[7],            /* store name */
    'items': [{
      'name':     r[1],           /* product name */
      'code':     r[1],           /* product id / code (= SKU) */
      'quantity': r[6],
      'price':    r[5]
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
    var url = 'https://api.codinafrica.com/api/orders/apicreate'
      + '?key=' + encodeURIComponent(COD_KEY)
      + '&secret=' + encodeURIComponent(COD_SECRET)
      + '&source=SHEET';
    var resp = UrlFetchApp.fetch(url, options);
    Logger.log('Order ' + data.orderId + ' → HTTP ' + resp.getResponseCode() + ' ' + resp.getContentText());
    return { orderId: data.orderId, status: resp.getResponseCode(), body: resp.getContentText() };
  } catch (error) {
    Logger.log('Failed ' + data.orderId + ': ' + error);
    return { orderId: data.orderId, error: String(error) };
  }
}

/**
 * Legacy trigger target — no longer used (doPost forwards directly). Kept as a
 * harmless no-op so any leftover "on change" trigger does NOT error or double-send.
 * You can safely delete that trigger.
 */
function sendOrder(e) { /* intentionally does nothing now */ }

/**
 * TEST the carrier connection without placing a real order.
 * In the editor: pick `testForward` in the function dropdown → Run.
 * Then open "Executions" (left menu) to see the Codinafrica HTTP response.
 */
function testForward() {
  var sample = ['TEST-001', 'SKU123', 'Test Client', '+225 0700000000',
                'Cocody - Abidjan', 21600, 1, 'Cauri Shop', 'CI'];
  Logger.log(JSON.stringify(forwardToCodinafrica(sample)));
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
  // Optional SELLER / VENDEUR column (which Codinafrica account fulfils the order).
  // Add it at the END of the sheet so the position-based columns above stay intact.
  if (k.indexOf('SELLER') >= 0 || k.indexOf('VENDEUR') >= 0) return blank(d.seller);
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
