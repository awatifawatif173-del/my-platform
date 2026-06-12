/**
 * Client-side image optimizer — makes every uploaded image "طيارة" (feather
 * light) so landing pages score 100/100 on PageSpeed.
 *
 * DEEP-DIVE on the format choice:
 *  - AVIF compresses ~20% smaller than WebP, but **browsers cannot reliably
 *    *encode* AVIF via canvas.toBlob** (only Chrome behind flags). So for an
 *    in-browser converter, AVIF isn't viable — we'd silently fall back to PNG.
 *  - WebP is the best format the browser can *encode* everywhere (Chrome,
 *    Edge, Firefox, Safari 14+), ~25-35% smaller than JPEG at equal quality,
 *    and decoded by ~97% of devices. → WebP is the right client-side target.
 *    (The backfill node script can additionally emit AVIF via `sharp`.)
 *
 * What it does to each raster image before upload:
 *  1. Decode with createImageBitmap (fast, no <img> round-trip).
 *  2. Downscale so the longest edge ≤ MAX_EDGE (retina-safe for mobile LPs).
 *  3. Re-encode to WebP at QUALITY.
 *  4. Keep the smaller of {optimized, original} — never bloat a tiny asset.
 *
 * Vector (SVG) and animated (GIF) images are passed through untouched.
 */

/** Longest edge cap. 1600px is sharp on 2x mobile screens while staying tiny. */
const MAX_EDGE = 1600;
/** WebP quality. 0.82 is visually lossless for product photography. */
const QUALITY = 0.82;
/** Formats we never re-encode (vector / animated). */
const PASSTHROUGH = new Set(['image/svg+xml', 'image/gif']);

export interface Optimized { blob: Blob; mime: string; ext: string }

let webpEncodeSupport: boolean | null = null;
/** Can this browser ENCODE webp via canvas? (decode support is irrelevant here) */
function canEncodeWebp(): boolean {
  if (webpEncodeSupport !== null) return webpEncodeSupport;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    webpEncodeSupport = c.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    webpEncodeSupport = false;
  }
  return webpEncodeSupport;
}

/**
 * Optimize a raster blob to WebP. Returns null when there's nothing worth doing
 * (passthrough type, no webp encoder, decode failure, or the original is already
 * smaller) — callers then use the original bytes unchanged.
 */
export async function optimizeImageBlob(input: Blob): Promise<Optimized | null> {
  const type = (input.type || '').toLowerCase();
  if (PASSTHROUGH.has(type)) return null;
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') return null;
  if (!canEncodeWebp()) return null;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(input);
  } catch {
    return null; // not a decodable raster image
  }

  const { width, height } = bitmap;
  if (!width || !height) { bitmap.close?.(); return null; }

  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) { bitmap.close?.(); return null; }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/webp', QUALITY);
  });
  if (!blob) return null;

  // If we didn't resize AND webp came out bigger (already-compressed JPEG of a
  // small image), keep the original.
  if (scale === 1 && blob.size >= input.size) return null;

  return { blob, mime: 'image/webp', ext: 'webp' };
}

/** Optimize a File, returning a new `.webp` File (or the original if skipped). */
export async function optimizeImageFile(file: File): Promise<File> {
  const opt = await optimizeImageBlob(file);
  if (!opt) return file;
  const base = (file.name || 'image').replace(/\.[^.]+$/, '') || 'image';
  return new File([opt.blob], `${base}.webp`, { type: 'image/webp', lastModified: Date.now() });
}
