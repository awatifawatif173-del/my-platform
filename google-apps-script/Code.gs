/**
 * Cauri Shop → Google Sheets order sync (bound Apps Script Web App).
 *
 * HEADER-DRIVEN: it reads the sheet's first row (the headers) and writes each
 * incoming value under the matching column — in whatever order your headers
 * are. So if the carrier changes the columns later, you do NOT need to touch
 * this script again; just update the header row in the sheet.
 *
 * Recognised columns (any order, accents/case/spacing ignored):
 *   ORDER ID · PRODUCT ID · CONSTUMER/CUSTOMER NAME · PHONE NUMBER ·
 *   CITY/ADRESSE (or CITY, ADRESSE, ADDRESS, VILLE) · TOTAL PRICE (or PRICE) ·
 *   QUANTITY · STORE NAME · COUNTRY CODE · DATE
 *
 * Paste this into the sheet's Apps Script editor, Save, then Deploy as a Web
 * App (Execute as: Me · Who has access: Anyone). See GOOGLE_SHEETS_SETUP.md.
 */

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

// Open the /exec URL in a browser to confirm it's live.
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
