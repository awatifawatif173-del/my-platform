/**
 * Cauri Shop → Google Sheet → ML SHIP AFRICA   (ONE carrier · ONE account)
 * ───────────────────────────────────────────────────────────────────────────
 * PASTE THIS WHOLE FILE (replace everything). Then:
 *   1) Put your ML Ship SECRET in CONFIG.secret below (ML Ship → Settings → API,
 *      use the Copy button). The KEY is already filled.
 *   2) Save (💾).
 *   3) Deploy → Manage deployments → ✏️ (Edit) → Version: NEW VERSION →
 *      Execute as: ME · Who has access: ANYONE  (NOT "Anyone with Google
 *      account" — that blocks the store's anonymous POST!) → Deploy.
 *   4) Copy the /exec URL.
 *
 * BROWSER TESTS (open these URLs — no real order needed):
 *   .../exec                 → {"ok":true,"status":"ready"}        (app is live)
 *   .../exec?test=write      → writes ONE test row to the sheet    (sheet write OK)
 *   .../exec?test=forward    → forwards a test order to ML Ship     (carrier OK)
 *
 * Then: Vercel → Settings → Environment Variables → VITE_SHEET_WEBHOOK_URL =
 * that /exec URL → Save → REDEPLOY the site (VITE vars are build-time!).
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

// ── Entry points ────────────────────────────────────────────────────────────
function doGet(e) {
  var t = (e && e.parameter && e.parameter.test) ? String(e.parameter.test) : '';
  if (t === 'write')   return json({ ok: true, wrote: writeSample() });
  if (t === 'forward') return json({ ok: true, forward: forwardToMlShip(sampleOrder()) });
  return json({ ok: true, status: 'ready' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    var raw = (e && e.postData && e.postData.contents) || '{}';
    var body = JSON.parse(raw);
    var rows = body.rows || (body.orderId ? [body] : []);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = getOrCreateSheet(ss, CONFIG.tab);
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

    var results = [];
    for (var i = 0; i < rows.length; i++) {
      var d = rows[i];
      // STEP 1 — write the row to the sheet FIRST (must always succeed).
      try {
        sheet.appendRow(headers.map(function (h) { return valueForHeader(h, d); }));
      } catch (e1) {
        results.push({ orderId: d.orderId, sheetError: String(e1) });
        continue;
      }
      // STEP 2 — forward to ML Ship (a failure never affects the saved row).
      try { results.push(forwardToMlShip(d)); }
      catch (e2) { results.push({ orderId: d.orderId, forwardError: String(e2) }); }
    }
    return json({ ok: true, added: rows.length, results: results });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// ── Forwarding to ML Ship ─────────────────────────────────────────────────
function forwardToMlShip(d) {
  var payload = {
    orderId:   String(d.orderId == null ? '' : d.orderId),
    source:    CONFIG.source,
    fullName:  d.customerName,
    phone:     String(d.phone == null ? '' : d.phone),
    country:   d.countryCode,
    city:      d.cityAddress,
    address:   d.cityAddress,
    total:     Number(d.totalPrice) || 0,
    storeName: d.storeName,
    items: [{ name: d.productId, code: d.productId,
              quantity: Number(d.quantity) || 1, price: Number(d.totalPrice) || 0 }]
  };

  // 1) Webhook (key + secret in the URL).
  var url = CONFIG.base + '?key=' + encodeURIComponent(CONFIG.key)
          + '&secret=' + encodeURIComponent(CONFIG.secret)
          + '&source=' + encodeURIComponent(CONFIG.source);
  var r = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions: true, headers: { 'User-Agent': UA }
  });
  var code = r.getResponseCode(), text = r.getContentText();
  Logger.log('webhook ' + payload.orderId + ' -> HTTP ' + code + ' ' + text);
  if (code >= 200 && code < 300 && !/provide a token|invalid|denied/i.test(text)) {
    return { orderId: payload.orderId, via: 'webhook', status: code, body: text };
  }

  // 2) Token flow: apilogin -> x-auth-token -> create.
  var lr = UrlFetchApp.fetch(CONFIG.login, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ key: CONFIG.key, secret: CONFIG.secret }),
    muteHttpExceptions: true, headers: { 'User-Agent': UA }
  });
  var token = extractToken(lr.getContentText());
  Logger.log('apilogin ' + payload.orderId + ' -> HTTP ' + lr.getResponseCode()
    + ' token=' + (token ? 'yes' : 'no') + ' ' + lr.getContentText());
  if (token) {
    var r2 = UrlFetchApp.fetch(CONFIG.base, {
      method: 'post', contentType: 'application/json;charset=utf-8',
      payload: JSON.stringify(payload), muteHttpExceptions: true,
      headers: { 'x-auth-token': token, 'User-Agent': UA }
    });
    Logger.log('create+token ' + payload.orderId + ' -> HTTP ' + r2.getResponseCode() + ' ' + r2.getContentText());
    return { orderId: payload.orderId, via: 'token', status: r2.getResponseCode(), body: r2.getContentText() };
  }
  return { orderId: payload.orderId, via: 'webhook', status: code, body: text };
}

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

// ── Test helpers (run from the editor OR via .../exec?test=…) ───────────────
function sampleOrder() {
  return {
    orderId: 'TEST-' + new Date().getTime(), productId: 'TEST-SKU',
    customerName: 'Client Test', phone: '0700000000', cityAddress: 'Abidjan',
    totalPrice: 1000, quantity: 1, storeName: 'Cauri Shop', countryCode: 'CI'
  };
}

function writeSample() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getOrCreateSheet(ss, CONFIG.tab);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var d = sampleOrder();
  sheet.appendRow(headers.map(function (h) { return valueForHeader(h, d); }));
  return d.orderId;
}

function testWrite()   { Logger.log('Wrote row: ' + writeSample()); }
function testForward() { Logger.log(JSON.stringify(forwardToMlShip(sampleOrder()))); }

// ── Sheet helpers ─────────────────────────────────────────────────────────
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
