/**
 * PHASE 2 — Import / seed script.
 *
 * Hydrates a FRESH Supabase project from the JSON produced by export-data.mjs.
 * Rows are upserted (so re-running is safe/idempotent) in foreign-key-safe
 * order: products first, then orders and product_views that reference them.
 *
 * Point it at the NEW project:
 *   DEST_SUPABASE_URL=...                  # new project URL
 *   DEST_SUPABASE_SERVICE_ROLE_KEY=...     # new project service_role key (secret!)
 *
 * Run:  node scripts/import-data.mjs [infile.json]   (default ./data-export.json)
 *
 * Before running, apply ALL migrations in db/migrations/ to the new project so
 * every table/column/policy exists. This script only moves data.
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.DEST_SUPABASE_URL;
const KEY = process.env.DEST_SUPABASE_SERVICE_ROLE_KEY;
const IN = process.argv[2] || 'data-export.json';

if (!URL || !KEY) {
  console.error('✖ Missing DEST_SUPABASE_URL or DEST_SUPABASE_SERVICE_ROLE_KEY in the environment (.env).');
  process.exit(1);
}

const supabase = createClient(URL, KEY, { auth: { persistSession: false } });

/** Upsert rows in chunks so a large table never exceeds request limits. */
async function upsertAll(table, rows, conflictKey) {
  if (!rows || rows.length === 0) { console.log(`· ${table}: nothing to import`); return; }
  const CHUNK = 500;
  let done = 0;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict: conflictKey });
    if (error) throw new Error(`[${table}] ${error.message}`);
    done += chunk.length;
    console.log(`· ${table}: ${done}/${rows.length}`);
  }
}

/** Verify child rows still point at an existing product (FK integrity check). */
function checkIntegrity(bundle) {
  const productIds = new Set((bundle.products ?? []).map((p) => p.id));
  const orphanViews = (bundle.product_views ?? []).filter((v) => !productIds.has(v.product_id));
  if (orphanViews.length > 0) {
    console.warn(`⚠ ${orphanViews.length} product_views reference a missing product_id ` +
      `(kept as-is — product_views.product_id is a free text column, not a hard FK). ` +
      `Example: ${orphanViews[0].product_id}`);
  }
}

async function main() {
  const bundle = JSON.parse(readFileSync(IN, 'utf8'));
  console.log(`→ Importing ${IN} into ${URL}`);
  console.table(bundle.counts ?? {});
  checkIntegrity(bundle);

  // Parents before children to preserve referential order.
  await upsertAll('products', bundle.products, 'id');
  await upsertAll('orders', bundle.orders, 'id');
  await upsertAll('product_views', bundle.product_views, 'product_id,visitor_id');

  console.log('✓ Import complete.');
}

main().catch((err) => {
  console.error('✖ Import failed:', err.message);
  process.exit(1);
});
