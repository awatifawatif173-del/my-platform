/**
 * Cauri Shop → Google Sheet → ANY COD/shipping carrier (multi-carrier relay).
 *
 * WHY THIS EXISTS: some carriers (e.g. ML Ship Africa) reject the order API when
 * it is called from a datacenter IP (Vercel/AWS) — they answer "Access denied
 * provide a token". The SAME call from Google Apps Script (a Google IP) is
 * accepted. So we route every order through this Web App: it writes the row to
 * the sheet AND forwards it to the right carrier, from Google's network.
 *
 * The storefront posts EXACTLY:
 *   { "rows": [ { orderId, date, productId, customerName, phone, cityAddress,
 *                 totalPrice, quantity, storeName, countryCode, seller, carrier,
 *                 color, size, currency }, ... ] }
 *   (see src/lib/sheetSync.ts → buildSheetRows / syncOrderToSheet)
 *
 * Each row's `carrier` + `seller` pick the account in CARRIERS below.
 *
 * SETUP:
 *   1) Paste this whole file into the Sheet's Apps Script (Extensions > Apps Script).
 *   2) Fill the key/secret of each carrier+seller you use in CARRIERS below.
 *   3) Deploy → New deployment → Web app (Execute as: Me · Who has access: Anyone).
 *      Copy the /exec URL → set VITE_SHEET_WEBHOOK_URL on Vercel → redeploy site.
 *   4) (Optional) Run `testForward` and open "Executions" to see each carrier's
 *      raw HTTP response without placing a real order.
 */

// ── CARRIER ACCOUNTS ───────────────────────────────────────────────────────
// kind: 'apicreate' = the …/api/orders/apicreate family (COD in Africa, ML Ship,
//        CodPay, ShipCOD, Boxleo). It tries the key+secret webhook first, then
//        the documented token flow (apilogin → x-auth-token) as a fallback.
//        'codzos' = CodZoss (POST /api/v1/orders-create, api_token in the body).
// Fill ONLY the carriers/sellers you actually use. Leave the rest as-is.
var CARRIERS = {
  cod_in_africa: {
    base: 'https://api.codinafrica.com/api/orders/apicreate', kind: 'apicreate',
    accounts: {
      us:    { key: 'PUT_COD_US_KEY',    secret: 'PUT_COD_US_SECRET' },
      hamza: { key: 'PUT_COD_HAMZA_KEY', secret: 'PUT_COD_HAMZA_SECRET' }
    }
  },
  ml_ship_africa: {
    base: 'https://api.mlshipafrica.app/api/orders/apicreate', kind: 'apicreate',
    accounts: {
      us: { key: 'PUT_MLSHIP_KEY', secret: 'PUT_MLSHIP_SECRET' }
    }
  },
  codpay: {
    base: 'https://api.codpay.net/api/orders/apicreate', kind: 'apicreate',
    accounts: { us: { key: 'PUT_CODPAY_KEY', secret: 'PUT_CODPAY_SECRET' } }
  },
  shipcod: {
    base: 'https://api.shipcod.delivery/api/orders/apicreate', kind: 'apicreate',
    accounts: { us: { key: 'PUT_SHIPCOD_KEY', secret: 'PUT_SHIPCOD_SECRET' } }
  },
  boxleo: {
    base: 'https://boxleo-backend-nml82.ondigitalocean.app/api/orders/apicreate', kind: 'apicreate',
    accounts: { us: { key: 'PUT_BOXLEO_KEY', secret: 'PUT_BOXLEO_SECRET' } }
  },
  codzos: {
    base: 'https://codzoss.app/api/v1/orders-create', kind: 'codzos',
    accounts: { us: { key: 'PUT_CODZOS_API_TOKEN', secret: '' } }
  }
};

var DEFAULT_CARRIER = 'cod_in_africa';
var DEFAULT_SELLER = 'us';

var UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
       + '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

var DEFAULT_HEADERS = [
  'ORDER ID', 'PRODUCT ID', 'CONSTUMER NAME', 'PHONE NUMBER', 'CITY/ADRESSE',
  'Total Price', 'QUANTITY', 'STORE NAME', 'COUNTRY CODE', 'CARRIER', 'SELLER'
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // serialize concurrent orders

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var rows = body.rows || (body.orderId ? [body] : []);

    var results = [];
    rows.forEach(function (d) {
      var carrierKey = norm(d && d.carrier != null ? d.carrier : DEFAULT_CARRIER);
      var sellerKey  = norm(d && d.seller  != null ? d.seller  : DEFAULT_SELLER);
      var carrier = CARRIERS[carrierKey] || CARRIERS[DEFAULT_CARRIER];
      var account = carrier.accounts[sellerKey] || carrier.accounts[DEFAULT_SELLER]
                 || carrier.accounts[Object.keys(carrier.accounts)[0]];

      // Write to a tab named after the carrier (+ seller when several accounts).
      var tabName = prettyCarrier(carrierKey)
        + (Object.keys(carrier.accounts).length > 1 ? ' - ' + sellerKey : '');
      var sheet = getOrCreateSheet(ss, tabName);
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      sheet.appendRow(headers.map(function (h) { return valueForHeader(h, d); }));

      // Forward to the carrier from Google's network.
      results.push(forwardToCarrier(d, carrier, account, tabName));
    });

    return json({ ok: true, added: rows.length, results: results });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function doGet() { return json({ ok: true, status: 'ready' }); }

// ── Forwarding ──────────────────────────────────────────────────────────────
function forwardToCarrier(d, carrier, account, tab) {
  if (!account || !account.key || String(account.key).indexOf('PUT_') === 0) {
    return { tab: tab, orderId: d.orderId, skipped: 'no credentials configured' };
  }
  try {
    if (carrier.kind === 'codzos') return forwardCodzos(d, carrier, account, tab);
    return forwardApiCreate(d, carrier, account, tab);
  } catch (err) {
    Logger.log('[' + tab + '] Failed ' + d.orderId + ': ' + err);
    return { tab: tab, orderId: d.orderId, error: String(err) };
  }
}

/** The …/api/orders/apicreate family: webhook first, token flow as fallback. */
function forwardApiCreate(d, carrier, account, tab) {
  var payload = {
    orderId: d.orderId, source: 'SHEET',
    fullName: d.customerName, phone: d.phone,
    country: d.countryCode, city: d.cityAddress, address: d.cityAddress,
    total: d.totalPrice, storeName: d.storeName,
    items: [{ name: d.productId, code: d.productId, quantity: d.quantity, price: d.totalPrice }]
  };

  // 1) Webhook (key+secret in the URL).
  var url = carrier.base + '?key=' + encodeURIComponent(account.key)
          + '&secret=' + encodeURIComponent(account.secret) + '&source=SHEET';
  var r = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions: true, headers: { 'User-Agent': UA }
  });
  var code = r.getResponseCode(), text = r.getContentText();
  Logger.log('[' + tab + '] webhook ' + d.orderId + ' → HTTP ' + code + ' ' + text);
  if (code >= 200 && code < 300 && !/provide a token|invalid|denied/i.test(text)) {
    return { tab: tab, orderId: d.orderId, via: 'webhook', status: code, body: text };
  }

  // 2) Token flow: apilogin → x-auth-token.
  var origin = carrier.base.split('/api/')[0]; // e.g. https://api.mlshipafrica.app
  var lr = UrlFetchApp.fetch(origin + '/api/users/apilogin', {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ key: account.key, secret: account.secret }),
    muteHttpExceptions: true, headers: { 'User-Agent': UA }
  });
  var token = extractToken(lr.getContentText());
  Logger.log('[' + tab + '] apilogin ' + d.orderId + ' → HTTP ' + lr.getResponseCode()
    + ' token=' + (token ? 'yes' : 'no') + ' ' + lr.getContentText());
  if (token) {
    var r2 = UrlFetchApp.fetch(carrier.base, {
      method: 'post', contentType: 'application/json;charset=utf-8',
      payload: JSON.stringify(payload), muteHttpExceptions: true,
      headers: { 'x-auth-token': token, 'User-Agent': UA }
    });
    Logger.log('[' + tab + '] create+token ' + d.orderId + ' → HTTP ' + r2.getResponseCode()
      + ' ' + r2.getContentText());
    return { tab: tab, orderId: d.orderId, via: 'token', status: r2.getResponseCode(), body: r2.getContentText() };
  }
  return { tab: tab, orderId: d.orderId, via: 'webhook', status: code, body: text };
}

/** CodZoss: POST /api/v1/orders-create, api_token in the body, single product. */
function forwardCodzos(d, carrier, account, tab) {
  var payload = {
    api_token: account.key,
    recipient: d.customerName, phone: d.phone,
    address: d.cityAddress, city: d.cityAddress,
    product_qt: d.quantity, product: d.productId,
    amount: d.totalPrice, country: d.countryCode
  };
  var r = UrlFetchApp.fetch(carrier.base, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions: true, headers: { 'User-Agent': UA }
  });
  Logger.log('[' + tab + '] codzos ' + d.orderId + ' → HTTP ' + r.getResponseCode() + ' ' + r.getContentText());
  return { tab: tab, orderId: d.orderId, via: 'codzos', status: r.getResponseCode(), body: r.getContentText() };
}

/** Pull a token from an apilogin response (guards against {content,status:400}). */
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
  if (sheet.getLastRow() === 0) sheet.appendRow(DEFAULT_HEADERS);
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
  if (k.indexOf('CARRIER') >= 0 || k.indexOf('TRANSPORT') >= 0) return blank(d.carrier);
  if (k.indexOf('SELLER') >= 0 || k.indexOf('VENDEUR') >= 0) return blank(d.seller);
  if (k.indexOf('COLOR') >= 0 || k.indexOf('COULEUR') >= 0) return blank(d.color);
  if (k.indexOf('SIZE') >= 0 || k.indexOf('TAILLE') >= 0 || k.indexOf('POINTURE') >= 0) return blank(d.size);
  if (k === 'CURRENCY' || k === 'CURRENCYCODE' || k === 'DEVISE') return blank(d.currency);
  if (k.indexOf('CITY') >= 0 || k.indexOf('ADRESSE') >= 0 || k.indexOf('ADDRESS') >= 0 || k.indexOf('VILLE') >= 0) return blank(d.cityAddress);
  if (k.indexOf('DATE') >= 0) return blank(d.date);
  return '';
}

function testForward() {
  var sample = {
    orderId: 'TEST-DIAG', productId: 'TEST-SKU', customerName: 'Test Client',
    phone: '+225 0700000000', cityAddress: 'Abidjan', totalPrice: 1000,
    quantity: 1, storeName: 'Cauri Shop', countryCode: 'CI',
    carrier: 'ml_ship_africa', seller: 'us'
  };
  var carrier = CARRIERS[sample.carrier];
  var account = carrier.accounts[sample.seller];
  Logger.log(JSON.stringify(forwardToCarrier(sample, carrier, account, 'TEST')));
}

function norm(s) { return String(s == null ? '' : s).toLowerCase().trim(); }
function normName(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }
function prettyCarrier(slug) { return String(slug).replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }
function blank(v) { return v == null ? '' : v; }
function num(v) { return v == null ? '' : v; }
function json(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function sendOrder(e) { /* legacy on-change trigger target — no-op */ }
