/**
 * Supabase Storage helpers — the single path images take to get OUT of the
 * database and INTO the `product-images` bucket.
 *
 * Why this exists: the legacy admin saved every uploaded image as a base64
 * `data:` URL straight into Postgres text columns (`products.image`,
 * `products.images`, `store_config.*`, and inline in the `description` HTML).
 * Those rows are megabytes each and are re-sent on every read — the main
 * driver of our egress blow-up. Here we upload the raw bytes once to Storage
 * and persist only the lightweight public URL.
 *
 * All helpers are idempotent on input that's already a URL: pass an http(s)
 * URL (or anything that isn't a `data:` URL) and it's returned unchanged, so
 * re-saving an existing product never re-uploads.
 */
import { supabase } from './supabase';
import { optimizeImageBlob } from './imageOptimize';

export const PRODUCT_IMAGES_BUCKET = 'product-images';

/** True for a base64 `data:` URL — the only thing we need to lift into Storage. */
export function isDataUrl(src: unknown): src is string {
  return typeof src === 'string' && src.startsWith('data:');
}

/** Map a MIME type to a file extension for the stored object's key. */
function extForMime(mime: string): string {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/avif': 'avif',
    'image/svg+xml': 'svg',
  };
  return map[mime.toLowerCase()] ?? 'bin';
}

function randomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Decode a `data:` URL into a Blob without inflating it through a string copy. */
function dataUrlToBlob(dataUrl: string): { blob: Blob; mime: string } {
  const match = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) throw new Error('Invalid data URL');
  const mime = match[1] || 'application/octet-stream';
  const isBase64 = !!match[2];
  const data = match[3];
  if (isBase64) {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return { blob: new Blob([bytes], { type: mime }), mime };
  }
  return { blob: new Blob([decodeURIComponent(data)], { type: mime }), mime };
}

/**
 * Upload a Blob/File to the product-images bucket and return its public URL.
 * Objects are cached aggressively (1 year, immutable) since each key is unique.
 */
async function uploadBlob(blob: Blob, mime: string, folder: string): Promise<string> {
  // Single choke point: optimize EVERY image to lightweight WebP before it
  // ever reaches Storage (product photos, description images, store images,
  // ad assets — all go through here). Falls back to the original bytes when
  // optimization isn't applicable (SVG/GIF, or already-tiny).
  let outBlob = blob;
  let outMime = mime;
  try {
    const opt = await optimizeImageBlob(blob);
    if (opt) { outBlob = opt.blob; outMime = opt.mime; }
  } catch {
    /* keep the original on any optimizer hiccup */
  }

  const path = `${folder}/${randomId()}.${extForMime(outMime)}`;
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, outBlob, { contentType: outMime, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Upload a raw File (the no-base64 fast path used by file pickers). */
export function uploadImageFile(file: File, folder = 'products'): Promise<string> {
  return uploadBlob(file, file.type || 'application/octet-stream', folder);
}

/**
 * Normalize one image value to a persisted URL:
 *   - `data:` URL  → uploaded, returns the public Storage URL
 *   - anything else (http(s) URL, empty, already-stored URL) → returned as-is
 * Never throws on a non-data input; on upload failure it rethrows so callers
 * can surface the error instead of silently persisting base64 again.
 */
export async function persistImage(src: string, folder = 'products'): Promise<string> {
  if (!isDataUrl(src)) return src;
  const { blob, mime } = dataUrlToBlob(src);
  return uploadBlob(blob, mime, folder);
}

/** Persist an array of image values, preserving order. */
export function persistImages(srcs: string[], folder = 'products'): Promise<string[]> {
  return Promise.all((srcs ?? []).map((s) => persistImage(s, folder)));
}

/**
 * Lift every inline base64 image inside an HTML fragment (the rich-text
 * `description`, which can embed several heavy funnel banners) into Storage,
 * rewriting each `src` to the uploaded URL. Falls back to the original HTML if
 * there's no DOM available (SSR/tests) or nothing to do.
 */
export async function persistHtmlImages(html: string, folder = 'descriptions'): Promise<string> {
  if (!html || !html.includes('data:image') || typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const imgs = Array.from(doc.querySelectorAll('img'));
  const dataImgs = imgs.filter((img) => isDataUrl(img.getAttribute('src')));
  if (dataImgs.length === 0) return html;
  await Promise.all(
    dataImgs.map(async (img) => {
      try {
        img.setAttribute('src', await persistImage(img.getAttribute('src')!, folder));
      } catch {
        /* leave this one as-is rather than failing the whole save */
      }
    }),
  );
  return doc.body.innerHTML;
}
