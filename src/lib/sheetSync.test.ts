/**
 * Standalone test:  npx tsx src/lib/sheetSync.test.ts
 * Validates buildSheetRows for the new carrier sheet layout.
 */
import { buildSheetRows, formatSheetDate } from './sheetSync';

let fails = 0;
const eq = (label: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? '✓' : '✗'} ${label}` + (ok ? '' : `\n   got ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`));
  if (!ok) fails++;
};

eq('date format', formatSheetDate(new Date('2026-06-05T13:42:07+01:00')), '05/06/2026 13:42:07');

// New layout example row.
const row = buildSheetRows({
  orderRef: 'XX_001',
  fullName: 'CONSTUMER NAME',
  phone: '06 00 00 00 00',
  addressCity: 'CITY OU ADRESSE',
  date: new Date('2026-06-05T13:42:07+01:00'),
  items: [{ sku: 'kt6qye4z', unitPrice: 21600, quantity: 1, packQuantity: 1 }],
}, 'Storeino', 'CI')[0];

eq('orderId', row.orderId, 'XX_001');
eq('productId = SKU', row.productId, 'kt6qye4z');
eq('customerName', row.customerName, 'CONSTUMER NAME');
eq('phone', row.phone, '06 00 00 00 00');
eq('cityAddress (merged)', row.cityAddress, 'CITY OU ADRESSE');
eq('totalPrice', row.totalPrice, 21600);
eq('quantity', row.quantity, 1);
eq('storeName', row.storeName, 'Storeino');
eq('countryCode', row.countryCode, 'CI');

// 2-pack @ 57 800 → Total Price = 57 800 (NOT divided), QUANTITY = 2 units.
const pack = buildSheetRows({
  orderRef: 'A', fullName: 'X', phone: '0', addressCity: 'Abidjan',
  items: [{ sku: 'COD20803', unitPrice: 57800, quantity: 1, packQuantity: 2 }],
}, 'Cauri Store', 'CI')[0];
eq('2-pack total price', pack.totalPrice, 57800);
eq('2-pack quantity', pack.quantity, 2);

console.log(`\n${fails === 0 ? '✅ ALL PASSED' : `❌ ${fails} FAILED`}`);
process.exit(fails === 0 ? 0 : 1);
