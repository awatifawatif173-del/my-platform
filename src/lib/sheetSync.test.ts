/**
 * Standalone test:  npx tsx src/lib/sheetSync.test.ts
 * Validates buildSheetRows for the new carrier sheet layout.
 */
import { buildSheetRows, formatSheetDate, countryCodeFromPhone } from './sheetSync';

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

// COUNTRY CODE derived from the phone prefix
eq('phone +225 → CI', countryCodeFromPhone('+225 07 00 00 00 00'), 'CI');
eq('phone 00241 → GA', countryCodeFromPhone('00241 06 00 00 00'), 'GA');
eq('phone 212… → MA', countryCodeFromPhone('212612345678'), 'MA');
eq('local 077… → empty (fallback)', countryCodeFromPhone('077173218'), '');

// CITY/ADRESSE merges "address, city" with a dash
eq('city/address dash', buildSheetRows({
  orderRef: 'C', fullName: 'X', phone: '+225 0700000000', addressCity: 'Zeng Libreville, Libreville',
  items: [{ sku: 'S', unitPrice: 1000, quantity: 1, packQuantity: 1 }],
})[0].cityAddress, 'Zeng Libreville - Libreville');

// phone wins over the default for the country code
eq('phone overrides default country', buildSheetRows({
  orderRef: 'D', fullName: 'X', phone: '+241 060000000', addressCity: 'Libreville',
  items: [{ sku: 'S', unitPrice: 1000, quantity: 1, packQuantity: 1 }],
}, 'Cauri Shop', 'CI')[0].countryCode, 'GA');

// The product's market (country) wins over the phone prefix and the default.
eq('product country overrides phone', buildSheetRows({
  orderRef: 'E', fullName: 'X', phone: '+225 0700000000', addressCity: 'Libreville',
  items: [{ sku: 'S', country: 'GA', unitPrice: 1000, quantity: 1, packQuantity: 1 }],
}, 'Cauri Shop', 'CI')[0].countryCode, 'GA');

// The product's seller account is forwarded in the payload.
eq('seller forwarded', buildSheetRows({
  orderRef: 'F', fullName: 'X', phone: '+225 0700000000', addressCity: 'Abidjan',
  items: [{ sku: 'S', seller: 'hamza', unitPrice: 1000, quantity: 1, packQuantity: 1 }],
})[0].seller, 'hamza');

// Missing seller falls back to the primary account ('us').
eq('seller defaults to us', buildSheetRows({
  orderRef: 'G', fullName: 'X', phone: '+225 0700000000', addressCity: 'Abidjan',
  items: [{ sku: 'S', unitPrice: 1000, quantity: 1, packQuantity: 1 }],
})[0].seller, 'us');

console.log(`\n${fails === 0 ? '✅ ALL PASSED' : `❌ ${fails} FAILED`}`);
process.exit(fails === 0 ? 0 : 1);
