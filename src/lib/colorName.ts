/**
 * Human color names from a hex value.
 *
 * Storefront colors are stored as { name, hex } but the name is optional in the
 * admin and is frequently left blank — the merchant just picks a swatch. A blank
 * name used to break selection (every option compared equal) and meant the order
 * captured no color at all. Here we always resolve a readable French label:
 * the explicit name when set, otherwise the nearest named color to the hex
 * (so an unnamed white/black swatch reads "Blanc" / "Noir"), so the choice is
 * selectable, shows clearly, and travels with the order for per-color stats.
 */

const PALETTE: { name: string; rgb: [number, number, number] }[] = [
  { name: 'Blanc', rgb: [255, 255, 255] },
  { name: 'Noir', rgb: [0, 0, 0] },
  { name: 'Beige', rgb: [245, 245, 220] },
  { name: 'Gris', rgb: [128, 128, 128] },
  { name: 'Gris clair', rgb: [211, 211, 211] },
  { name: 'Rouge', rgb: [220, 20, 20] },
  { name: 'Bordeaux', rgb: [128, 0, 32] },
  { name: 'Rose', rgb: [255, 192, 203] },
  { name: 'Orange', rgb: [255, 140, 0] },
  { name: 'Jaune', rgb: [255, 215, 0] },
  { name: 'Vert', rgb: [34, 139, 34] },
  { name: 'Kaki', rgb: [128, 107, 42] },
  { name: 'Turquoise', rgb: [64, 224, 208] },
  { name: 'Bleu', rgb: [30, 80, 200] },
  { name: 'Bleu marine', rgb: [0, 0, 80] },
  { name: 'Violet', rgb: [128, 0, 128] },
  { name: 'Marron', rgb: [120, 72, 40] },
  { name: 'Or', rgb: [212, 175, 55] },
  { name: 'Argent', rgb: [192, 192, 192] },
];

function hexToRgb(hex: string): [number, number, number] | null {
  const s = (hex ?? '').trim();
  const m6 = /^#?([0-9a-f]{6})$/i.exec(s);
  if (m6) {
    const n = parseInt(m6[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m3 = /^#?([0-9a-f]{3})$/i.exec(s);
  if (m3) {
    const c = m3[1];
    return [parseInt(c[0] + c[0], 16), parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16)];
  }
  return null;
}

/** Nearest named color (French) to a hex, or "Couleur N" if the hex is invalid. */
export function colorName(hex: string, fallbackIndex = 0): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return `Couleur ${fallbackIndex + 1}`;
  let best = PALETTE[0];
  let bestDist = Infinity;
  for (const p of PALETTE) {
    const d = (p.rgb[0] - rgb[0]) ** 2 + (p.rgb[1] - rgb[1]) ** 2 + (p.rgb[2] - rgb[2]) ** 2;
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best.name;
}

/** The explicit color name if provided, else a hex-derived (or indexed) label. */
export function resolveColorLabel(c: { name?: string; hex?: string } | undefined, index = 0): string {
  const explicit = c?.name?.trim();
  if (explicit) return explicit;
  return colorName(c?.hex ?? '', index);
}
