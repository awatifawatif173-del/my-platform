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
  productId: 'COD20803',
  customerName: 'Constant',
  phone: '077173218',
  address: 'Zeng Libreville',
  city: 'Libreville',
  unitPrice: 28900, // 57 800 / 2
  quantity: 2,      // 1 pack × 2 units
  store: 'Cauri Store',
});

console.log(`\n${fails === 0 ? '✅ ALL PASSED' : `❌ ${fails} FAILED`}`);
process.exit(fails === 0 ? 0 : 1);
