/**
 * Cauri Shop  ⇄  Google Sheets  ⇄  COD in Africa (Codinafrica)
 *
 * TWO halves live together in this ONE Apps Script project:
 *
 *   PART 1 — Store → Sheet (Web App):   doPost() receives each order from the
 *            storefront and appends a row (header-driven, any column order).
 *   PART 2 — Sheet → Codinafrica (trigger):  sendOrder() runs on every sheet
 *            change and POSTs the new row to the Codinafrica API. This is the
 *            CARRIER'S OFFICIAL code — keep it as-is; only set your key/secret.
 *
 * The columns must stay in this order (Codinafrica reads them by position):
 *   [0]ORDER ID [1]PRODUCT ID [2]CONSTUMER NAME [3]PHONE NUMBER
 *   [4]CITY/ADRESSE [5]Total Price [6]QUANTITY [7]STORE NAME [8]COUNTRY CODE
 *
 * SETUP — see GOOGLE_SHEETS_SETUP.md:
 *   1) Paste this whole file into Extensions → Apps Script → Code.gs → Save.
 *   2) In PART 2, replace YOUR_API_KEY / YOUR_API_SECRET with the values the
 *      carrier gave you.
 *   3) Deploy → New deployment → Web app (Execute as: Me · Access: Anyone) →
 *      copy the /exec URL (put it in VITE_SHEET_WEBHOOK_URL on Vercel).
 *   4) Triggers (⏰ icon) → Add Trigger → function: sendOrder · source: From
 *      spreadsheet · event: On change → Save.
 */

/* ============================================================
 * PART 1 — Store → Sheet  (Web App endpoint)
 * ============================================================ */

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

    rows.forEach(function (d) {
      sheet.appendRow(headers.map(function (h) { return valueForHeader(h, d); }));
    });

    return json({ ok: true, added: rows.length });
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

/* ============================================================
 * PART 2 — Sheet → COD in Africa  (on-change trigger)
 * Official Codinafrica code. ⚠️ Replace YOUR_API_KEY / YOUR_API_SECRET
 * below with the credentials the carrier gave you.
 * ============================================================ */

/* Get data */
function lastRowData() {
  var ss = SpreadsheetApp.getActive();
  var sheet = ss.getActiveSheet();
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  var lastRowData = sheet.getRange(lastRow, 1, 1, lastCol).getValues();
  return lastRowData[0];
}

/* Order creation API */
function sendOrder(e) {
  if (e.changeType == "INSERT_ROW" || e.changeType == "EDIT") {

    var lastRow = lastRowData();
    var data = {
      'orderId':   lastRow[0], /* Order id */
      'fullName':  lastRow[2], /* customer Name */
      'phone':     lastRow[3], /* customer phone */
      'country':   lastRow[8], /* country code */
      'city':      lastRow[4],
      'address':   lastRow[4],
      'total':     lastRow[5], /* Total price order */
      'storeName': lastRow[7], /* Store Name */
      'items': [{
        'name':     lastRow[1], /* Name product */
        'code':     lastRow[1], /* id or code product */
        'quantity': lastRow[6],
        'price':    lastRow[5]  /* Unit price product */
      }]
    };

    var options = {
      'method': 'post',
      'contentType': 'application/json',
      'payload': JSON.stringify(data),
      'timeout': '0',
      'muteHttpExceptions': true,
      'headers': {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/113.0.0.0 Safari/537.36'
      }
    };

    try {
      var response = UrlFetchApp.fetch(
        "https://api.codinafrica.com/api/orders/apicreate?key=YOUR_API_KEY&secret=YOUR_API_SECRET&source=SHEET",
        options
      );
      Logger.log(`Order ${data.orderId} sent successfully: ${response.getContentText()}`);
    } catch (error) {
      Logger.log(`Failed to send order ${data.orderId}: ${error}`);
    }
  }
}
/* End Api Create Order Codinafrica Code */
