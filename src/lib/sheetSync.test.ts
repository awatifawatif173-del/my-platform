/**
 * Standalone test:  npx tsx src/lib/sheetSync.test.ts
 * Validates buildSheetRows against the merchant's sheet row:
 *   CAURI-UTORDMOIUGV | 05/06/2026 13:42:07 | COD20803 | Constant | 077173218 |
 *   Zeng Libreville | Libreville | 28900 | 2 | Cauri Store
 */
import { buildSheetRows, formatSheetDate, splitAddress } from './sheetSync';

let fails = 0;
const eq = (label: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? '✓' : '✗'} ${label}` + (ok ? '' : `\n   got ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`));
  if (!ok) fails++;
};

eq('date DD/MM/YYYY HH:mm:ss (Libreville)', formatSheetDate(new Date('2026-06-05T13:42:07+01:00')), '05/06/2026 13:42:07');
eq('splitAddress', splitAddress('Zeng Libreville, Libreville'), { address: 'Zeng Libreville', city: 'Libreville' });
eq('splitAddress (no comma)', splitAddress('Libreville'), { address: 'Libreville', city: 'Libreville' });

const rows = buildSheetRows({
  orderRef: 'CAURI-UTORDMOIUGV',
  fullName: 'Constant',
  phone: '077173218',
  addressCity: 'Zeng Libreville, Libreville',
  date: new Date('2026-06-05T13:42:07+01:00'),
  items: [{ sku: 'COD20803', unitPrice: 57800, quantity: 1, packQuantity: 2 }], // 2-pack @ 57 800
}, 'Cauri Store');

eq('one row', rows.length, 1);
eq('full row', rows[0], {
  orderId: 'CAURI-UTORDMOIUGV',
  date: '05/06/2026 13:42:07',
  productId: 'COD20803',     // = product SKU
  customerName: 'Constant',
  phone: '077173218',
  address: 'Zeng Libreville',
  city: 'Libreville',
  unitPrice: 57800, // TOTAL paid for the line, NOT divided
  quantity: 2,      // 2 physical units
  store: 'Cauri Store',
});

// 1 unit bought once → its own price, qty 1
eq('single unit', buildSheetRows({
  orderRef: 'A', fullName: 'X', phone: '0', addressCity: 'Libreville',
  items: [{ sku: 'S1', unitPrice: 28900, quantity: 1, packQuantity: 1 }],
}, 'Cauri Store')[0].unitPrice, 28900);

// 3-pack @ 75 000 → 75 000 in price, 3 units
const three = buildSheetRows({
  orderRef: 'B', fullName: 'X', phone: '0', addressCity: 'Libreville',
  items: [{ sku: 'S2', unitPrice: 75000, quantity: 1, packQuantity: 3 }],
}, 'Cauri Store')[0];
eq('3-pack price', three.unitPrice, 75000);
eq('3-pack qty', three.quantity, 3);

console.log(`\n${fails === 0 ? '✅ ALL PASSED' : `❌ ${fails} FAILED`}`);
process.exit(fails === 0 ? 0 : 1);
