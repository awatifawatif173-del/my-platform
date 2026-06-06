/**
 * Cauri Shop → Google Sheets order sync (bound Apps Script Web App).
 *
 * Paste this into the Sheet's Apps Script editor (Extensions → Apps Script),
 * then deploy as a Web App (see GOOGLE_SHEETS_SETUP.md). The storefront POSTs
 * each order here and this appends one row per product, in the exact column
 * order of your sheet.
 */

// Exact header order of the sheet (used only if the sheet is empty).
var HEADERS = [
  'ORDER ID', 'DATE', 'PRODUCT ID', 'CONSTUMER NAME', 'PHONE NUMBER',
  'ADRESSE', 'CITY', 'UNIT PRICE', 'QUANTITY', 'STORE'
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // serialize concurrent orders so rows never collide

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);

    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var rows = body.rows || (body.orderId ? [body] : []);

    rows.forEach(function (d) {
      sheet.appendRow([
        d.orderId || '',
        d.date || '',
        d.productId || '',
        d.customerName || '',
        d.phone || '',
        d.address || '',
        d.city || '',
        d.unitPrice != null ? d.unitPrice : '',
        d.quantity != null ? d.quantity : '',
        d.store || ''
      ]);
    });

    return json({ ok: true, added: rows.length });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// Health check — open the /exec URL in a browser to confirm it's live.
function doGet() {
  return json({ ok: true, status: 'ready' });
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
