/**
 * Standalone mapping test (no test framework needed):
 *   npx tsx src/lib/shipping/codNetwork.test.ts
 *
 * Validates buildCodOrderPayload against the merchant's official template row
 * from ORDERS_OF_TEST.csv:
 *   CAURI-UTORDMOIUGV, 05/06/2026 13:42:07, COD20803, Constant, 077173218,
 *   Zeng Libreville, Libreville, 28900, 2, Cauri Store
 */
import { buildCodOrderPayload, formatCodDate, perUnitPrice, toPlainAmount } from './codNetwork';

let failures = 0;
function check(label: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? '✓' : '✗'} ${label}` + (ok ? '' : `\n    got:  ${JSON.stringify(got)}\n    want: ${JSON.stringify(want)}`));
  if (!ok) failures++;
}

// 1) DATE column format, timezone-deterministic (UTC).
check('formatCodDate', formatCodDate('2026-06-05T13:42:07Z', 'UTC'), '05/06/2026 13:42:07');

// 2) UNIT PRICE has no separators, and pack→unit derivation (57 800 / 2 = 28 900).
check('toPlainAmount strips decimals', toPlainAmount(28900.0), 28900);
check('perUnitPrice 57800/2', perUnitPrice(57800, 2), 28900);

// 3) Full payload from the template row.
const payload = buildCodOrderPayload({
  reference: 'CAURI-UTORDMOIUGV',
  isoDate: '2026-06-05T13:42:07Z',
  timeZone: 'UTC',
  customerName: 'Constant',
  customerPhone: '077173218',
  address: 'Zeng Libreville',
  city: 'Libreville',
  country: 'GA',
  store: 'Cauri Store',
  items: [{ name: 'Pack Éclat Premium', sku: 'COD20803', unitPrice: 28900, quantity: 2 }],
});

check('reference (ORDER ID)', payload.reference, 'CAURI-UTORDMOIUGV');
check('date (DATE)', payload.date, '05/06/2026 13:42:07');
check('customer_name', payload.customer_name, 'Constant');
check('customer_phone', payload.customer_phone, '077173218');
check('customer_address (ADRESSE)', payload.customer_address, 'Zeng Libreville');
check('customer_city (CITY)', payload.customer_city, 'Libreville');
check('customer_country', payload.customer_country, 'GA');
check('store (STORE)', payload.store, 'Cauri Store');
check('products[0].sku (PRODUCT ID)', payload.products[0].sku, 'COD20803');
check('products[0].price (UNIT PRICE)', payload.products[0].price, 28900);
check('products[0].quantity (QUANTITY)', payload.products[0].quantity, 2);

// 4) The serialized body must never contain a thousands separator in the amount.
const body = JSON.stringify(payload);
check('no thousands separator in body', /"price":28900/.test(body) && !/28,900/.test(body), true);

console.log(`\n${failures === 0 ? '✅ ALL CHECKS PASSED' : `❌ ${failures} CHECK(S) FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
