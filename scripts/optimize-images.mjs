/**
 * Backfill: convert EXISTING product images (and store images) to lightweight
 * WebP, re-upload to Storage, and rewrite the DB to point at the new URLs.
 *
 * New uploads are already optimized client-side (src/lib/imageOptimize.ts);
 * this one-shot script does the same to everything that's already in the store
 * so the whole catalog becomes "طيارة" (feather-light) for 100/100 PageSpeed.
 *
 * Only touches images hosted in OUR Supabase bucket that aren't already .webp.
 * External images (e.g. Unsplash CDN) are left alone. Re-runnable: a URL that
 * already points at /optimized/*.webp is skipped.
 *
 *   SUPABASE_URL=...                  # project URL
 *   SUPABASE_SERVICE_ROLE_KEY=...     # service_role secret (bypasses RLS)
 *
 * Run:  npm run images:optimize            (dry-run report)
 *       npm run images:optimize -- --apply (actually convert + write)
 */
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';

const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = 'product-images';
const MAX_EDGE = 1600;
const QUALITY = 80;
const APPLY = process.argv.includes('--apply');

if (!URL || !KEY) {
  console.error('✖ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in the environment (.env).');
  process.exit(1);
}

const supabase = createClient(URL, KEY, { auth: { persistSession: false } });
const publicPrefix = `${URL.replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}/`;

/** A storage image we should convert (in our bucket, raster, not already webp). */
function isConvertible(u) {
  if (typeof u !== 'string' || !u.startsWith(publicPrefix)) return false;
  if (/\.webp(\?|$)/i.test(u)) return false;
  if (/\.svg(\?|$)/i.test(u)) return false;
  if (/\.gif(\?|$)/i.test(u)) return false;
  return true;
}

const cache = new Map(); // original URL → new URL (dedupe shared images)
let converted = 0;
let bytesBefore = 0;
let bytesAfter = 0;

/** Download → sharp → webp → upload → return new public URL (or original on failure). */
async function optimizeUrl(u) {
  if (!isConvertible(u)) return u;
  if (cache.has(u)) return cache.get(u);
  try {
    const res = await fetch(u);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const input = Buffer.from(await res.arrayBuffer());
    const out = await sharp(input)
      .rotate() // respect EXIF orientation
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer();
    bytesBefore += input.length;
    bytesAfter += out.length;

    let newUrl = u;
    if (APPLY) {
      const path = `optimized/${cryptoRandom()}.webp`;
      const up = await supabase.storage.from(BUCKET).upload(path, out, {
        contentType: 'image/webp', cacheControl: '31536000', upsert: false,
      });
      if (up.error) throw up.error;
      newUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    }
    converted++;
    cache.set(u, newUrl);
    return newUrl;
  } catch (e) {
    console.warn(`  ⚠ skip ${u.slice(0, 70)}… (${e.message})`);
    cache.set(u, u);
    return u;
  }
}

function cryptoRandom() {
  return (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
}

/** Rewrite <img src> inside description HTML. */
async function optimizeHtml(html) {
  if (typeof html !== 'string' || !html.includes('<img')) return html;
  const matches = [...html.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)];
  let out = html;
  for (const m of matches) {
    const src = m[1];
    if (!isConvertible(src)) continue;
    const next = await optimizeUrl(src);
    if (next !== src) out = out.split(src).join(next);
  }
  return out;
}

async function fetchAll(table, cols) {
  const PAGE = 1000;
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from(table).select(cols).range(from, from + PAGE - 1);
    if (error) throw new Error(`[${table}] ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

async function run() {
  console.log(`→ ${APPLY ? 'APPLYING' : 'DRY-RUN'} image optimization on ${URL}`);

  // ── Products ──
  const products = await fetchAll('products', 'id,image,images,description');
  for (const p of products) {
    const newImage = await optimizeUrl(p.image);
    const newImages = Array.isArray(p.images) ? await Promise.all(p.images.map(optimizeUrl)) : p.images;
    const newDesc = await optimizeHtml(p.description);
    const changed = newImage !== p.image
      || JSON.stringify(newImages) !== JSON.stringify(p.images)
      || newDesc !== p.description;
    if (changed && APPLY) {
      const { error } = await supabase.from('products')
        .update({ image: newImage, images: newImages, description: newDesc })
        .eq('id', p.id);
      if (error) console.warn(`  ⚠ update product ${p.id}: ${error.message}`);
      else console.log(`  ✓ product ${p.id}`);
    }
  }

  // ── Store config (logo + sliders) ──
  const { data: cfg } = await supabase.from('store_config').select('*').maybeSingle();
  if (cfg) {
    const logo_url = await optimizeUrl(cfg.logo_url);
    const desktop = Array.isArray(cfg.desktop_slider_images) ? await Promise.all(cfg.desktop_slider_images.map(optimizeUrl)) : cfg.desktop_slider_images;
    const mobile = Array.isArray(cfg.mobile_slider_images) ? await Promise.all(cfg.mobile_slider_images.map(optimizeUrl)) : cfg.mobile_slider_images;
    if (APPLY) {
      await supabase.from('store_config').update({ logo_url, desktop_slider_images: desktop, mobile_slider_images: mobile }).eq('id', cfg.id ?? 1);
      console.log('  ✓ store_config');
    }
  }

  const saved = bytesBefore > 0 ? Math.round((1 - bytesAfter / bytesBefore) * 100) : 0;
  console.log('────────────────────────────');
  console.log(`Images ${APPLY ? 'converted' : 'convertible'}: ${converted}`);
  console.log(`Size: ${(bytesBefore / 1e6).toFixed(2)} MB → ${(bytesAfter / 1e6).toFixed(2)} MB  (−${saved}%)`);
  if (!APPLY) console.log('\nDry-run only. Re-run with `-- --apply` to write the changes.');
}

run().catch((e) => { console.error('✖ Failed:', e.message); process.exit(1); });
