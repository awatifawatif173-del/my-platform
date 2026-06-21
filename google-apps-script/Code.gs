/**
 * Cauri Shop → Google Sheet → ML SHIP AFRICA   (ONE carrier · ONE account)
 * ───────────────────────────────────────────────────────────────────────────
 * This Web App belongs to the ML SHIP AFRICA sheet ONLY. (Each carrier/service
 * gets its OWN sheet with its OWN copy of this file.)
 *
 * The store posts:  { "rows": [ { orderId, productId, customerName, phone,
 *   cityAddress, totalPrice, quantity, storeName, countryCode, ... }, ... ] }
 * For every row it: (1) appends it to the sheet, (2) forwards it to ML Ship.
 *
 * Why through Apps Script? ML Ship's API rejects calls from datacenter IPs
 * ("provide a token") but accepts them from Google Apps Script's IP. So the
 * order is sent from here, Google-side. It tries the simple webhook first, then
 * the documented token flow (apilogin → x-auth-token) as a fallback.
 *
 * SETUP
 *   1) Paste this whole file in the sheet's Apps Script (Extensions > Apps Script).
 *   2) Put your ML Ship SECRET in CONFIG.secret below (ML Ship → Settings → API,
 *      use the Copy button — don't retype it). The KEY is already filled.
 *   3) Deploy → New deployment → Web app · Execute as: Me · Access: Anyone →
 *      Deploy → Authorize → copy the /exec URL.
 *   4) Vercel → Settings → Environment Variables → VITE_SHEET_WEBHOOK_URL = that
 *      /exec URL → Save → Redeploy.
 *   5) (Test) pick `testForward` → Run → open "Executions" to see ML Ship's
 *      exact response, without placing a real order.
 */

var CONFIG = {
  base:   'https://api.mlshipafrica.app/api/orders/apicreate',
  login:  'https://api.mlshipafrica.app/api/users/apilogin',
  key:    'pv58sgmmn9qnmqpmsxm3zgzpqtyjnxq0szqilv0j',
  secret: 'PUT_YOUR_ML_SHIP_SECRET',   // ← ML Ship → Settings → API (Copy button)
  tab:    'Orders',
  source: 'SHEET'
};

var UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
       + '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

var HEADERS = [
  'ORDER ID', 'PRODUCT ID', 'CONSTUMER NAME', 'PHONE NUMBER', 'CITY/ADRESSE',
  'Total Price', 'QUANTITY', 'STORE NAME', 'COUNTRY CODE'
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var rows = body.rows || (body.orderId ? [body] : []);

    var sheet = getOrCreateSheet(ss, CONFIG.tab);
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

    var results = [];
    rows.forEach(function (d) {
      // STEP 1 — write the row to the sheet FIRST. This must always succeed,
      // independently of the carrier forward below.
      try {
        sheet.appendRow(headers.map(function (h) { return valueForHeader(h, d); }));
      } catch (e1) {
        results.push({ orderId: d.orderId, sheetError: String(e1) });
        return;
      }
      // STEP 2 — forward to ML Ship. A forward failure NEVER affects the row
      // that is already safely in the sheet.
      var fwd;
      try { fwd = forwardToMlShip(d); } catch (e2) { fwd = { orderId: d.orderId, error: String(e2) }; }
      results.push(fwd);
    });

    return json({ ok: true, added: rows.length, results: results });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function doGet() { return json({ ok: true, status: 'ready' }); }

/** Forward ONE order to ML Ship: webhook first, token flow as fallback. */
function forwardToMlShip(d) {
  var payload = {
    orderId:   String(d.orderId),
    source:    CONFIG.source,
    fullName:  d.customerName,
    phone:     String(d.phone),
    country:   d.countryCode,
    city:      d.cityAddress,
    address:   d.cityAddress,
    total:     Number(d.totalPrice) || 0,
    storeName: d.storeName,
    items: [{ name: d.productId, code: d.productId,
              quantity: Number(d.quantity) || 1, price: Number(d.totalPrice) || 0 }]
  };

  // 1) Webhook (key + secret in the URL) — the simple method.
  var url = CONFIG.base + '?key=' + encodeURIComponent(CONFIG.key)
          + '&secret=' + encodeURIComponent(CONFIG.secret)
          + '&source=' + encodeURIComponent(CONFIG.source);
  var r = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions: true, headers: { 'User-Agent': UA }
  });
  var code = r.getResponseCode(), text = r.getContentText();
  Logger.log('webhook ' + payload.orderId + ' → HTTP ' + code + ' ' + text);
  if (code >= 200 && code < 300 && !/provide a token|invalid|denied/i.test(text)) {
    return { orderId: payload.orderId, via: 'webhook', status: code, body: text };
  }

  // 2) Token flow: apilogin → x-auth-token → create.
  var lr = UrlFetchApp.fetch(CONFIG.login, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ key: CONFIG.key, secret: CONFIG.secret }),
    muteHttpExceptions: true, headers: { 'User-Agent': UA }
  });
  var token = extractToken(lr.getContentText());
  Logger.log('apilogin ' + payload.orderId + ' → HTTP ' + lr.getResponseCode()
    + ' token=' + (token ? 'yes' : 'no') + ' ' + lr.getContentText());
  if (token) {
    var r2 = UrlFetchApp.fetch(CONFIG.base, {
      method: 'post', contentType: 'application/json;charset=utf-8',
      payload: JSON.stringify(payload), muteHttpExceptions: true,
      headers: { 'x-auth-token': token, 'User-Agent': UA }
    });
    Logger.log('create+token ' + payload.orderId + ' → HTTP ' + r2.getResponseCode() + ' ' + r2.getContentText());
    return { orderId: payload.orderId, via: 'token', status: r2.getResponseCode(), body: r2.getContentText() };
  }
  return { orderId: payload.orderId, via: 'webhook', status: code, body: text };
}

/** Pull a token from an apilogin response (ignores {content,status:400} errors). */
function extractToken(text) {
  try {
    var j = JSON.parse(text);
    if (typeof j.status === 'number' && (j.status < 200 || j.status >= 300)) return '';
    if (typeof j.token === 'string' && j.token.length > 6) return j.token;
    if (j.content && typeof j.content === 'object' && typeof j.content.token === 'string') return j.content.token;
    if (typeof j.content === 'string' && j.content.length >= 16 && !/\s|invalid|denied|error|required/i.test(j.content)) return j.content;
  } catch (e) {}
  return '';
}

/** STEP-1 TEST — append a sample row to the sheet WITHOUT touching the carrier.
 *  Run this; a row must appear in the "Orders" tab. Confirms the sheet write. */
function testWrite() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getOrCreateSheet(ss, CONFIG.tab);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var d = {
    orderId: 'TEST-WRITE-' + new Date().getTime(), productId: 'SKU-TEST',
    customerName: 'Client Test', phone: '0700000000', cityAddress: 'Abidjan',
    totalPrice: 1000, quantity: 1, storeName: 'Cauri Shop', countryCode: 'CI'
  };
  sheet.appendRow(headers.map(function (h) { return valueForHeader(h, d); }));
  Logger.log('Wrote test row to "' + CONFIG.tab + '". Open the sheet to confirm.');
}

/** STEP-2 TEST — forward to ML Ship without a real order (see "Executions"). */
function testForward() {
  Logger.log(JSON.stringify(forwardToMlShip({
    orderId: 'TEST-DIAG', productId: 'TEST-SKU', customerName: 'Test Client',
    phone: '+225 0700000000', cityAddress: 'Abidjan', totalPrice: 1000,
    quantity: 1, storeName: 'Cauri Shop', countryCode: 'CI'
  })));
}

function getOrCreateSheet(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    var target = normName(name), all = ss.getSheets();
    for (var i = 0; i < all.length; i++) {
      if (normName(all[i].getName()) === target) { sheet = all[i]; break; }
    }
  }
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  return sheet;
}

function valueForHeader(header, d) {
  var k = String(header).toUpperCase().replace(/[^A-Z]/g, '');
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

function normName(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }
function blank(v) { return v == null ? '' : v; }
function num(v) { return v == null ? '' : v; }
function json(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function sendOrder(e) { /* legacy on-change trigger target — no-op */ }
