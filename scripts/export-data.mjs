/**
 * PHASE 2 — Export script.
 *
 * Dumps the live `products`, `orders`, and `product_views` tables to a single
 * clean JSON file (default: ./data-export.json) so they can be re-seeded into a
 * fresh Supabase project with zero manual entry.
 *
 * Reads with the SERVICE ROLE key so Row Level Security never hides a row.
 *
 *   SUPABASE_URL=...                 # source project URL
 *   SUPABASE_SERVICE_ROLE_KEY=...    # source project service_role key (secret!)
 *
 * Run:  node scripts/export-data.mjs [outfile.json]
 *
 * The service_role key bypasses all security — keep it in .env (gitignored),
 * never commit it, never ship it to the browser.
 */
import 'dotenv/config';
import { writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OUT = process.argv[2] || 'data-export.json';

if (!URL || !KEY) {
  console.error('✖ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in the environment (.env).');
  process.exit(1);
}

const supabase = createClient(URL, KEY, { auth: { persistSession: false } });

/** Fetch every row of a table, paginated, ordered for deterministic output. */
async function fetchAll(table, orderBy) {
  const PAGE = 1000;
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from(table).select('*').range(from, from + PAGE - 1);
    if (orderBy) q = q.order(orderBy, { ascending: true });
    const { data, error } = await q;
    if (error) throw new Error(`[${table}] ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

async function main() {
  console.log(`→ Exporting from ${URL}`);
  // Order matters for the import: parents (products) before children
  // (orders, product_views) that reference them.
  const products = await fetchAll('products', 'created_at');
  const orders = await fetchAll('orders', 'created_at');
  const product_views = await fetchAll('product_views', 'first_seen');

  const bundle = {
    exported_at: new Date().toISOString(),
    source: URL,
    counts: { products: products.length, orders: orders.length, product_views: product_views.length },
    products,
    orders,
    product_views,
  };

  writeFileSync(OUT, JSON.stringify(bundle, null, 2));
  console.log(`✓ Wrote ${OUT}`);
  console.table(bundle.counts);
}

main().catch((err) => {
  console.error('✖ Export failed:', err.message);
  process.exit(1);
});
