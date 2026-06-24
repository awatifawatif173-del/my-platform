import type { ReactNode } from 'react';
import { useMemo, useState, useRef, useCallback, useEffect, lazy, Suspense } from 'react';
import { ShieldCheck, Truck, BadgeCheck, ShoppingCart, Minus, Plus, ChevronLeft, ChevronRight, Sparkles, Flame, Check } from 'lucide-react';
import type { CheckoutLineItem } from './CheckoutSheet';
import { currencyForCountry, priceParts } from '../lib/currency';
import { resolveColorLabel } from '../lib/colorName';
import { fireEvent } from '../lib/pixels';
import { fetchStoreConfig } from '../lib/storefront-products';

// The checkout sheet (and the animation library it pulls in) is only needed
// once the shopper actually opens it — so it's code-split out of the initial
// product-page bundle for a much faster first paint.
const CheckoutSheet = lazy(() => import('./CheckoutSheet').then((m) => ({ default: m.CheckoutSheet })));

/** Add loading="lazy" + decoding="async" to every <img> in an HTML fragment
 *  that doesn't already declare them — offscreen description images shouldn't
 *  block first paint. Pure string transform (SSR-safe, cheap). */
function lazifyHtmlImages(html: string): string {
  if (!html || !html.includes('<img')) return html;
  return html.replace(/<img\b((?:[^>]*?))>/gi, (full, attrs: string) => {
    let a = attrs;
    if (!/\bloading\s*=/.test(a)) a += ' loading="lazy"';
    if (!/\bdecoding\s*=/.test(a)) a += ' decoding="async"';
    return `<img${a}>`;
  });
}

interface AnyProduct {
  id: string;
  slug?: string;
  // Advanced static catalog fields
  nameFr?: string;
  heroImage?: string;
  heroSubheadline?: string;
  reviewCount?: number;
  offers?: Array<{
    id: string;
    name: string;
    desc: string;
    price: number;
    originalPrice: number;
    savings: number;
    badge?: string;
  }>;
  // Storefront / Supabase fields
  name?: string;
  subtitle?: string;
  price?: number;
  originalPrice?: number;
  carrier?: string;
  image?: string;
  images?: string[];
  rating?: number;
  description?: string;
  colors?: { name: string; hex: string }[];
  sizes?: string[];
  /** Per-size SKU map (multi-SKU products) — overrides the product SKU when the
   *  selected size has its own carrier/COD reference. */
  sizeSkus?: Record<string, string>;
  upsells?: { label: string; quantity: number; price: number; unit?: string; comparePrice?: number }[];
}

interface NormalizedOffer {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  originalPrice?: number;
  savings: number;
  badge?: string;
  quantity: number;
  /** Merchant-defined unit word shown in the offer subtitle (e.g. "pièce"). */
  unitLabel: string;
}

interface NormalizedProduct {
  id: string;
  sku: string;
  country: string;
  seller: string;
  owner: string;
  carrier: string;
  name: string;
  subtitle: string;
  reviewCount: number;
  rating: number;
  images: string[];
  offers: NormalizedOffer[];
  description: string;
  colors: { name: string; hex: string }[];
  sizes: string[];
  sizeSkus: Record<string, string>;
  hasVariants: boolean;
  hasOffers: boolean;
  basePrice: number;
  baseOriginalPrice?: number;
}

function normalize(product: AnyProduct | undefined): NormalizedProduct {
  const id = product?.id ?? 'unknown';
  const name = product?.nameFr ?? product?.name ?? 'Produit';
  const subtitle = product?.heroSubheadline ?? product?.subtitle ?? '';
  const reviewCount = product?.reviewCount ?? 0;
  const rating = product?.rating ?? 4.8;
  const description = product?.description ?? '';
  const colors = Array.isArray(product?.colors) ? product!.colors : [];
  const sizes = Array.isArray(product?.sizes) ? product!.sizes : [];
  const sizeSkus = (product?.sizeSkus && typeof product.sizeSkus === 'object') ? product.sizeSkus : {};
  const hasVariants = colors.length > 0 || sizes.length > 0;

  const main = product?.heroImage ?? product?.image ?? '';
  const galleryExtras = Array.isArray(product?.images) ? product!.images.filter(Boolean) : [];
  const images = (() => {
    if (galleryExtras.length > 0) {
      // Use the explicit gallery; ensure the primary image is first if not already present.
      const seen = new Set<string>();
      const ordered: string[] = [];
      const push = (s: string) => { if (s && !seen.has(s)) { seen.add(s); ordered.push(s); } };
      if (main) push(main);
      galleryExtras.forEach(push);
      return ordered;
    }
    return main ? [main] : [];
  })();

  const basePrice = product?.price ?? 0;
  const baseOriginalPrice = product?.originalPrice;

  let offers: NormalizedOffer[] = [];
  if (product?.offers && product.offers.length > 0) {
    offers = product.offers.map((o) => ({
      id: o.id,
      title: o.name,
      subtitle: o.desc,
      price: o.price,
      originalPrice: o.originalPrice,
      savings: o.savings,
      badge: o.badge,
      quantity: 1,
      unitLabel: 'unité',
    }));
  } else if (product?.upsells && product.upsells.length > 0) {
    // Render ONLY the explicitly defined upsells — no auto "1 Unité" ghost entry.
    const referenceUnitPrice = basePrice > 0 ? basePrice : (product.upsells[0]?.price ?? 0);
    const baseUnitOriginal = baseOriginalPrice ?? Math.round(referenceUnitPrice * 1.4);
    offers = product.upsells.map((u, i) => {
      // Merchant-set struck price wins; otherwise auto-compute a believable
      // "before" price (qty × inflated unit) so the discount effect still shows.
      const autoOriginal = u.quantity * baseUnitOriginal;
      const original = u.comparePrice && u.comparePrice > u.price ? u.comparePrice : autoOriginal;
      // Merchant-typed unit word ("pièce", "sachet", "قطعة"…); falls back to
      // "unité" only when none was set. No automatic "s" so other languages work.
      const unitLabel = (u.unit && u.unit.trim()) || 'unité';
      return {
        id: `upsell-${i}`,
        title: u.label,
        subtitle: `${u.quantity} ${unitLabel}${!u.unit && u.quantity > 1 ? 's' : ''}`,
        price: u.price,
        originalPrice: original,
        savings: Math.max(0, original - u.price),
        badge: i === 1 ? 'Le plus choisi' : undefined,
        quantity: u.quantity,
        unitLabel,
      };
    });
  }

  return {
    id,
    sku: (product as { sku?: string } | undefined)?.sku ?? '',
    country: (product as { country?: string } | undefined)?.country ?? '',
    seller: (product as { seller?: string } | undefined)?.seller ?? 'us',
    owner: (product as { owner?: string } | undefined)?.owner ?? 'ismail',
    carrier: (product as { carrier?: string } | undefined)?.carrier ?? '',
    name,
    subtitle,
    reviewCount,
    rating,
    images,
    offers,
    description,
    colors,
    sizes,
    sizeSkus,
    hasVariants,
    hasOffers: offers.length > 0,
    basePrice,
    baseOriginalPrice,
  };
}

export function ProductTemplate({ product }: { product?: AnyProduct }) {
  const data = useMemo(() => normalize(product), [product]);

  const [activeImage, setActiveImage] = useState(0);
  const thumbTrackRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const goToImage = useCallback((idx: number) => {
    if (data.images.length === 0) return;
    const next = ((idx % data.images.length) + data.images.length) % data.images.length;
    setActiveImage(next);
    const track = thumbTrackRef.current;
    if (track) {
      const thumb = track.children[next] as HTMLElement | undefined;
      thumb?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [data.images.length]);

  const ctaSectionRef = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  const descRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ctaSectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setShowSticky(!entry.isIntersecting),
      { threshold: 0 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Render <pre><code> blocks inserted via the Code Block RTE button as live HTML.
  // TipTap HTML-encodes the content; textContent gives us the unescaped source.
  useEffect(() => {
    const el = descRef.current;
    if (!el) return;
    el.querySelectorAll('pre > code').forEach((code) => {
      const pre = code.parentElement;
      if (!pre) return;
      const rawHtml = code.textContent ?? '';
      const wrapper = document.createElement('div');
      wrapper.className = 'storefront-html-block';
      wrapper.innerHTML = rawHtml;
      // Execute any inline <script> tags so JS snippets work
      wrapper.querySelectorAll('script').forEach((s) => {
        const exec = document.createElement('script');
        exec.textContent = s.textContent;
        document.body.appendChild(exec);
        document.body.removeChild(exec);
      });
      pre.replaceWith(wrapper);
    });
  }, [data.description]);

  // No offer pre-selected — the shopper picks the pack they want themselves.
  const [selectedOfferId, setSelectedOfferId] = useState<string>('');
  const offersRef = useRef<HTMLDivElement>(null);
  // Track the color by INDEX (names are optional in the admin and are often
  // blank or duplicated — keying selection by name made every swatch compare
  // equal, so nothing was selectable). The label is resolved from the name or,
  // when blank, the nearest named color to the hex.
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const selectedColorLabel = data.colors.length > 0
    ? resolveColorLabel(data.colors[selectedColorIdx], selectedColorIdx)
    : '';
  const [selectedSize, setSelectedSize] = useState<string>(() => data.sizes[0] ?? '');
  const [quantity, setQuantity] = useState(1);

  // The product's market drives the displayed currency end-to-end (hero price,
  // offer cards, sticky CTA, and the checkout sheet). FCFA stays the default
  // when no market is set, so legacy products read identically.
  const currency = currencyForCountry(data.country);
  const CURRENCY_SYMBOL = currency.symbol;
  // Number only (no symbol), with the currency's decimals. The symbol is
  // rendered separately as a styled span, so the formatter must NOT append it
  // too — doing both produced the doubled "45 FC FC" / "45 $ $".
  const fmtAmount = (n: number) => priceParts(n, currency.code).value;

  // Lazy-load every image inside the rich-text description (these are offscreen
  // on first paint) — key for a 100/100 PageSpeed score on long landing pages.
  const lazyDescription = useMemo(() => lazifyHtmlImages(data.description), [data.description]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  // Once opened, keep it mounted so the close animation can play.
  const [checkoutMounted, setCheckoutMounted] = useState(false);
  const openCheckout = useCallback(() => {
    setCheckoutMounted(true);
    setCheckoutOpen(true);
  }, []);
  const fireAtcRef = useRef(false);

  // Warm store_config so the per-carrier sheet routing map is loaded before the
  // shopper reaches checkout (matters for ad traffic landing straight here).
  useEffect(() => { void fetchStoreConfig(); }, []);

  // Auto-advance the main image every 6s with a smooth fade. Restarts whenever
  // the shopper navigates manually (activeImage changes) and pauses while the
  // checkout is open. Disabled for single-image products.
  useEffect(() => {
    if (data.images.length < 2 || checkoutOpen) return;
    const t = setTimeout(() => goToImage(activeImage + 1), 6000);
    return () => clearTimeout(t);
  }, [activeImage, data.images.length, checkoutOpen, goToImage]);

  const selectedOffer = data.hasOffers
    ? data.offers.find((o) => o.id === selectedOfferId) ?? null
    : null;
  // True when offers exist but the shopper hasn't picked one yet.
  const needsOfferChoice = data.hasOffers && !selectedOffer;

  const unitPrice = selectedOffer?.price ?? data.basePrice;
  const lineTotal = unitPrice * quantity;
  const unitOriginalPrice = selectedOffer?.originalPrice ?? data.baseOriginalPrice;
  const discountPct = unitOriginalPrice && unitOriginalPrice > unitPrice
    ? Math.round(((unitOriginalPrice - unitPrice) / unitOriginalPrice) * 100)
    : 0;

  const variantSuffix = [
    selectedOffer?.title,
    selectedColorLabel && `Couleur: ${selectedColorLabel}`,
    selectedSize && `Taille: ${selectedSize}`,
  ].filter(Boolean).join(' · ');

  // Multi-SKU: when the selected size carries its own SKU, it overrides the
  // product-level SKU so the order syncs to the sheet with the right reference.
  const resolvedSku = (selectedSize && data.sizeSkus[selectedSize]?.trim()) || data.sku;

  const lineItems: CheckoutLineItem[] = [
    {
      id: `${data.id}-${selectedOffer?.id ?? 'base'}`,
      productId: data.id || undefined,
      sku: resolvedSku || undefined,
      country: data.country || undefined,
      seller: data.seller || undefined,
      carrier: data.carrier || undefined,
      owner: (data as { owner?: string }).owner || undefined,
      name: variantSuffix ? `${data.name} — ${variantSuffix}` : data.name,
      unitPrice,
      quantity,
      packQuantity: selectedOffer?.quantity ?? 1,
      image: data.images[activeImage] ?? '',
      color: selectedColorLabel || undefined,
      size: selectedSize || undefined,
      offer: selectedOffer?.title || undefined,
    },
  ];

  // Fire AddToCart + InitiateCheckout to every pixel the moment the shopper
  // commits to buy (opens the checkout). Re-reads fresh price/qty so the
  // reported value always matches the selected offer/variant.
  useEffect(() => {
    if (!checkoutOpen) { fireAtcRef.current = false; return; }
    if (fireAtcRef.current) return;
    fireAtcRef.current = true;
    const payload = {
      content_ids: [data.id],
      content_type: 'product',
      content_name: data.name,
      value: lineTotal,
      currency: currency.code,
      num_items: quantity,
      contents: [{ id: data.id, quantity }],
    };
    fireEvent('AddToCart', payload);
    fireEvent('InitiateCheckout', payload);
  }, [checkoutOpen, data.id, data.name, lineTotal, currency.code, quantity]);

  return (
    <div className="bg-[#F9F6F0] rounded-[16px] p-0 font-sans text-[#3E2723] overflow-hidden w-full max-w-6xl mx-auto">
      <div className="px-3.5 pt-3 pb-4.5 max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-[0.95fr_1fr] gap-4 md:gap-6 lg:gap-8 mt-2">

          {/* ── LEFT: Gallery ────────────────────────────── */}
          <div className="w-full mx-auto md:max-w-full">
            <div
              className="aspect-square bg-white border border-[#3E2723]/10 rounded-[16px] flex items-center justify-center relative overflow-hidden group select-none"
              onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchStartX.current;
                if (Math.abs(dx) > 40) goToImage(activeImage + (dx < 0 ? 1 : -1));
                touchStartX.current = null;
              }}
            >
              {discountPct > 0 && (
                <div className="absolute top-2 left-2 bg-[#3E2723] text-[#F9F6F0] text-[11px] font-medium px-2 py-1 rounded-full z-10 shadow-sm">
                  -{discountPct}%
                </div>
              )}
              <div className="absolute top-2 right-2 z-10 bg-white/90 backdrop-blur text-[#2E7D32] text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded-full border border-[#2E7D32]/20 inline-flex items-center gap-1 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D32] animate-pulse" />
                En stock
              </div>

              {data.images.length > 0 ? (
                data.images.map((src, i) => (
                  <img
                    key={`${src}-${i}`}
                    src={src}
                    alt={`${data.name} — vue ${i + 1}`}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    // The first image is the LCP element — tell the browser to
                    // fetch it first so the page paints as fast as possible.
                    fetchPriority={i === 0 ? 'high' : 'low'}
                    decoding={i === 0 ? 'sync' : 'async'}
                    className={[
                      'absolute inset-0 w-full h-full object-cover transition-opacity duration-400',
                      i === activeImage ? 'opacity-100' : 'opacity-0',
                    ].join(' ')}
                  />
                ))
              ) : (
                <div className="text-[#3E2723]/30 text-xs">Pas d'image</div>
              )}

              {data.images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Image précédente"
                    onClick={() => goToImage(activeImage - 1)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 backdrop-blur-sm border border-black/10 flex items-center justify-center shadow-md text-[#3E2723] hover:bg-white hover:scale-110 active:scale-95 transition-all duration-200 opacity-0 group-hover:opacity-100"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Image suivante"
                    onClick={() => goToImage(activeImage + 1)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 backdrop-blur-sm border border-black/10 flex items-center justify-center shadow-md text-[#3E2723] hover:bg-white hover:scale-110 active:scale-95 transition-all duration-200 opacity-0 group-hover:opacity-100"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5 z-20">
                    {data.images.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => goToImage(i)}
                        className={[
                          'rounded-full transition-all duration-300',
                          i === activeImage ? 'w-4 h-1.5 bg-[#FF9800]' : 'w-1.5 h-1.5 bg-white/60 hover:bg-white/90',
                        ].join(' ')}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {data.images.length > 1 && (
              <div
                ref={thumbTrackRef}
                className="flex gap-1.5 mt-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {data.images.map((src, i) => {
                  const isActive = i === activeImage;
                  return (
                    <button
                      key={`thumb-${i}`}
                      type="button"
                      onClick={() => goToImage(i)}
                      aria-label={`Voir l'image ${i + 1}`}
                      aria-pressed={isActive}
                      className={[
                        'relative aspect-square w-16 flex-shrink-0 rounded-[10px] overflow-hidden transition-all duration-200',
                        isActive
                          ? 'border-2 border-[#FF9800] ring-2 ring-[#FF9800]/20 scale-[1.02]'
                          : 'border border-[#3E2723]/15 hover:border-[#FF9800]/60',
                      ].join(' ')}
                    >
                      <img src={src} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── RIGHT: Info ─────────────────────────────── */}
          <div className="flex flex-col gap-2.5 min-w-0 w-full mx-auto md:max-w-full">

            {/* ── Premium trust chips (above title) ── */}
            <div className="flex gap-1.5 items-center flex-wrap">
              <span className="text-[11px] font-bold text-amber-800 bg-gradient-to-br from-amber-50 to-amber-100 px-2.5 py-1 rounded-full inline-flex items-center gap-1 border border-amber-200/70 shadow-sm">
                <Sparkles className="w-3 h-3 text-amber-600" />
                Premium Quality
              </span>
              <span className="text-[11px] font-bold text-emerald-800 bg-gradient-to-br from-emerald-50 to-emerald-100/60 px-2.5 py-1 rounded-full inline-flex items-center gap-1 border border-emerald-200/70 shadow-sm">
                <BadgeCheck className="w-3 h-3 text-emerald-600" />
                100% Authentique
              </span>
              {discountPct > 0 && (
                <span className="text-[11px] font-bold text-white bg-gradient-to-br from-[#FF9800] to-[#E07B25] px-2.5 py-1 rounded-full inline-flex items-center gap-1 shadow-sm shadow-[#FF9800]/30">
                  <Flame className="w-3 h-3" />
                  Offre 48h
                </span>
              )}
            </div>

            <div>
              <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-medium text-[#3E2723] m-0 leading-[1.2]">
                {data.name}
              </h1>
              {data.subtitle && (
                <p className="text-xs sm:text-sm text-[#3E2723]/70 mt-1 leading-[1.5]">
                  {data.subtitle}
                </p>
              )}
            </div>

            {/* ── Premium rating + verified reviews (below title) ── */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5 bg-gradient-to-br from-amber-50 to-amber-100/70 px-2.5 py-1 rounded-full border border-amber-200/70 shadow-sm">
                <span className="text-[#F5A623] text-[13px] tracking-[1.5px] leading-none drop-shadow-sm" aria-hidden="true">★★★★★</span>
                <span className="text-[12px] font-extrabold text-[#3E2723] tabular-nums">{data.rating.toFixed(1)}</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 flex items-center justify-center shadow-sm shadow-emerald-500/40">
                  <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                </span>
                Avis Vérifiés{data.reviewCount > 0 ? ` · ${data.reviewCount}` : ''}
              </div>
            </div>

            {/* ── Variants: Colors + Sizes (above offers) ── */}
            {data.hasVariants && (
              <div className="flex flex-wrap gap-x-6 gap-y-2 mt-1">
                {data.colors.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] sm:text-xs font-medium text-[#3E2723]/70 tracking-wide">
                      Couleur : <span className="font-bold text-[#3E2723]">{selectedColorLabel}</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {data.colors.map((c, i) => {
                        const active = i === selectedColorIdx;
                        const label = resolveColorLabel(c, i);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setSelectedColorIdx(i)}
                            title={label}
                            aria-pressed={active}
                            className={[
                              'inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full border-2 transition-all',
                              active
                                ? 'border-[#FF9800] bg-[#FF9800]/10 shadow-sm shadow-[#FF9800]/20'
                                : 'border-[#3E2723]/15 hover:border-[#FF9800]/50',
                            ].join(' ')}
                          >
                            <span
                              className="w-6 h-6 rounded-full border border-[#3E2723]/20 shrink-0"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span className={['text-xs font-bold', active ? 'text-[#3E2723]' : 'text-[#3E2723]/70'].join(' ')}>
                              {label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {data.sizes.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] sm:text-xs font-medium text-[#3E2723]/70 tracking-wide">
                      Taille : <span className="font-bold text-[#3E2723]">{selectedSize}</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {data.sizes.map((s) => {
                        const active = s === selectedSize;
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSelectedSize(s)}
                            aria-pressed={active}
                            className={[
                              'min-w-[36px] h-8 px-2 rounded-lg border-2 text-xs font-bold transition-all',
                              active
                                ? 'border-[#FF9800] bg-[#FF9800]/10 text-[#3E2723]'
                                : 'border-[#3E2723]/15 text-[#3E2723]/70 hover:border-[#FF9800]/40',
                            ].join(' ')}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── Offers / Upsells ── */}
            {data.hasOffers ? (
              <>
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#3E2723]/80 tracking-wide mt-0.5">
                  <span className="inline-flex w-4 h-4 items-center justify-center rounded-full bg-[#FF9800] text-white text-[10px] font-extrabold">1</span>
                  Choisissez votre offre :
                </div>
                <div ref={offersRef} className="flex flex-col gap-2.5 scroll-mt-20" role="radiogroup" aria-label="Choisir l'offre">
                  {data.offers.map((offer) => {
                    const isSelected = selectedOfferId === offer.id;
                    return (
                      <button
                        key={offer.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedOfferId(offer.id)}
                        className={[
                          'cauri-offer relative rounded-[16px] p-3 pr-3.5 flex items-center gap-2.5 cursor-pointer text-left transition-all duration-200 overflow-hidden',
                          isSelected
                            ? 'cauri-offer-selected border-2 border-[#FF9800] shadow-[0_6px_22px_rgba(255,152,0,0.28)]'
                            : 'bg-white border border-[#3E2723]/15 hover:border-[#FF9800]/50 hover:bg-[#FF9800]/[0.04] hover:shadow-sm',
                        ].join(' ')}
                      >
                        {/* Selected accent bar */}
                        <span className={['absolute left-0 top-0 bottom-0 w-1 transition-all duration-200', isSelected ? 'bg-[#FF9800]' : 'bg-transparent'].join(' ')} />
                        {offer.badge && (
                          <span className="absolute -top-2.5 right-3 bg-[#FF9800] text-white text-[10px] sm:text-[11px] font-bold px-2 py-[2px] rounded-full z-10 leading-none shadow-sm flex items-center gap-1">
                            <Flame className="w-2.5 h-2.5" /> {offer.badge}
                          </span>
                        )}
                        <span
                          className={[
                            'w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center transition-all duration-200',
                            isSelected ? 'bg-[#FF9800] scale-110 shadow-sm shadow-[#FF9800]/40' : 'border-[1.5px] border-[#3E2723]/25',
                          ].join(' ')}
                        >
                          {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3.5} />}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[13px] sm:text-sm font-extrabold text-[#3E2723] leading-tight">{offer.title}</span>
                          {offer.subtitle && (
                            <span className="block text-[11px] sm:text-xs text-[#3E2723]/70 truncate leading-tight">{offer.subtitle}</span>
                          )}
                        </span>
                        <span className="text-right shrink-0">
                          <span className="block text-lg sm:text-xl font-extrabold text-[#3E2723] leading-none mb-0.5 tabular-nums">
                            {fmtAmount(offer.price)} <span className="text-[11px] sm:text-xs font-bold text-[#3E2723]/60">{CURRENCY_SYMBOL}</span>
                          </span>
                          {offer.originalPrice && offer.originalPrice > offer.price && (
                            <span className="block text-[11px] text-[#3E2723]/45 line-through leading-none mb-0.5 tabular-nums">
                              {fmtAmount(offer.originalPrice)} {CURRENCY_SYMBOL}
                            </span>
                          )}
                          {offer.savings > 0 && (
                            <span className="inline-block text-[10px] sm:text-[11px] font-extrabold text-[#2E7D32] leading-none bg-[#2E7D32]/10 px-1.5 py-0.5 rounded-full">
                              −{fmtAmount(offer.savings)} {CURRENCY_SYMBOL}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#3E2723]">
                  {fmtAmount(data.basePrice)} <span className="text-sm font-medium text-[#3E2723]/60">{CURRENCY_SYMBOL}</span>
                </span>
                {data.baseOriginalPrice && data.baseOriginalPrice > data.basePrice && (
                  <span className="text-sm text-[#3E2723]/50 line-through">
                    {fmtAmount(data.baseOriginalPrice)} {CURRENCY_SYMBOL}
                  </span>
                )}
              </div>
            )}

            {/* Quantity & CTA */}
            <div ref={ctaSectionRef} className="flex gap-2 items-stretch mt-1">
              <div className="flex items-center bg-white border border-[#3E2723]/15 rounded-xl px-1">
                <button
                  type="button"
                  aria-label="Diminuer la quantité"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 flex items-center justify-center text-[#3E2723] rounded-lg bg-transparent cursor-pointer hover:bg-black/5 active:scale-95 transition"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span aria-live="polite" className="text-[13px] font-medium text-[#3E2723] min-w-[24px] text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Augmenter la quantité"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  className="w-7 h-7 flex items-center justify-center text-[#3E2723] rounded-lg bg-transparent cursor-pointer hover:bg-black/5 active:scale-95 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  // If offers exist but none picked, guide the shopper to choose
                  // first (gentle scroll + highlight) instead of opening checkout.
                  if (needsOfferChoice) {
                    offersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    return;
                  }
                  openCheckout();
                }}
                onPointerEnter={() => setCheckoutMounted(true)}
                className={[
                  'flex-1 bg-[#FF9800] text-white border-none rounded-xl py-2.5 px-3 text-[13px] sm:text-sm font-bold cursor-pointer',
                  'flex items-center justify-center gap-1.5 hover:bg-[#E68A00] active:scale-[0.99] transition shadow-sm shadow-[#FF9800]/30',
                  needsOfferChoice ? '' : 'cauri-cta-pulse',
                ].join(' ')}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                {needsOfferChoice
                  ? 'Choisissez votre offre'
                  : <>Commander · {fmtAmount(lineTotal)} {CURRENCY_SYMBOL}</>}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 mt-1">
              <TrustBadge icon={<ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF9800]" />} label="Paiement à la livraison" />
              <TrustBadge icon={<Truck className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF9800]" />} label="Livraison 24-72h" />
              <TrustBadge icon={<BadgeCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF9800]" />} label="Garantie satisfaction" />
            </div>
            <style>{`
              @keyframes cauriCtaPulse {
                0%, 100% { transform: scale(1); box-shadow: 0 2px 10px rgba(255,152,0,0.28); }
                50%      { transform: scale(1.012); box-shadow: 0 6px 20px rgba(255,152,0,0.55); }
              }
              .cauri-cta-pulse { animation: cauriCtaPulse 2s ease-in-out infinite; }
              @keyframes cauriOfferPop {
                0%   { transform: scale(1); }
                45%  { transform: scale(1.025); }
                100% { transform: scale(1); }
              }
              .cauri-offer-selected {
                background: linear-gradient(135deg, rgba(255,152,0,0.16) 0%, rgba(255,152,0,0.05) 100%);
                animation: cauriOfferPop 0.32s ease-out;
              }
              .cauri-offer { will-change: transform; }
              @media (prefers-reduced-motion: reduce) {
                .cauri-cta-pulse, .cauri-offer-selected { animation: none; }
              }
            `}</style>
          </div>
        </div>

        {/* ── Description (rendered HTML from Rich Text Editor) ── */}
        {data.description && (
          <div className="mt-6 sm:mt-8 mb-4 bg-white border-y sm:border border-[#3E2723]/10 sm:rounded-[14px] overflow-hidden -mx-3.5 sm:mx-0">
            <div
              ref={descRef}
              className="storefront-product-description"
              dangerouslySetInnerHTML={{ __html: lazyDescription }}
            />
            <style>{`
              .storefront-product-description {
                color: #3E2723;
                font-size: 0.95rem;
                line-height: 1.65;
                word-break: break-word;
              }
              /* Long landing-page funnels can stack many tall images. Skip the
                 rendering/layout work for the parts still far off-screen so the
                 initial paint stays instant even on weak phones. */
              .storefront-product-description > img,
              .storefront-product-description > p:has(> img:only-child) {
                content-visibility: auto;
                contain-intrinsic-size: auto 600px;
              }
              /* Text/heading/list elements get horizontal padding so they don't touch the card edge.
                 Images explicitly opt out below to form a seamless landing-page funnel. */
              .storefront-product-description > h1,
              .storefront-product-description > h2,
              .storefront-product-description > h3,
              .storefront-product-description > p,
              .storefront-product-description > ul,
              .storefront-product-description > ol,
              .storefront-product-description > blockquote,
              .storefront-product-description > hr {
                padding-left: 1.5rem;
                padding-right: 1.5rem;
              }
              /* Top/bottom breathing room only when the first/last block is text */
              .storefront-product-description > *:first-child { margin-top: 1.25rem; }
              .storefront-product-description > *:last-child { margin-bottom: 1.25rem; }
              /* When the first/last block is an image, kill that padding for a true edge-to-edge funnel */
              .storefront-product-description > img:first-child,
              .storefront-product-description > p:first-child:has(> img:only-child) { margin-top: 0; }
              .storefront-product-description > img:last-child,
              .storefront-product-description > p:last-child:has(> img:only-child) { margin-bottom: 0; }

              .storefront-product-description h1 {
                font-size: 1.6rem;
                font-weight: 800;
                margin: 1rem 0 0.6rem;
                line-height: 1.25;
              }
              .storefront-product-description h2 {
                font-size: 1.3rem;
                font-weight: 800;
                margin: 1rem 0 0.5rem;
                color: #3E2723;
                line-height: 1.3;
              }
              .storefront-product-description h3 {
                font-size: 1.1rem;
                font-weight: 700;
                margin: 0.75rem 0 0.4rem;
              }
              .storefront-product-description p { margin: 0.4rem 0 0.7rem; }
              .storefront-product-description strong { font-weight: 700; color: #3E2723; }
              .storefront-product-description em { font-style: italic; }
              .storefront-product-description ul,
              .storefront-product-description ol {
                margin: 0.5rem 0 0.9rem;
                padding-left: 2.9rem; /* 1.5rem container padding + 1.4rem list indent */
                padding-right: 1.5rem;
              }
              .storefront-product-description ul { list-style: disc; }
              .storefront-product-description ol { list-style: decimal; }
              .storefront-product-description li { margin: 0.25rem 0; }
              .storefront-product-description a {
                color: #FF9800;
                text-decoration: underline;
                font-weight: 600;
              }
              /* ── Visual Funnel: stacked images render edge-to-edge with zero gaps ── */
              .storefront-product-description img {
                max-width: 100%;
                height: auto;
                margin: 0;
                padding: 0;
                border-radius: 0;
                display: block;
              }
              /* Default to full-width when the user hasn't manually resized.
                 Images resized via the RTE carry an explicit width attribute
                 which we respect (aspect ratio is preserved via height:auto). */
              .storefront-product-description img:not([width]):not([style*="width"]) {
                width: 100%;
              }
              .storefront-product-description img[width],
              .storefront-product-description img[style*="width"] {
                margin-left: auto;
                margin-right: auto;
              }
              /* Alignment set in the rich-text editor (desktop only — mobile is
                 always full-bleed, see the @media rule below). */
              .storefront-product-description img[data-align="left"]  { margin-left: 0; margin-right: auto; }
              .storefront-product-description img[data-align="right"] { margin-left: auto; margin-right: 0; }
              /* TipTap wraps images in <p>; strip its padding/margin so the funnel stays seamless */
              .storefront-product-description > p:has(> img:only-child) {
                padding: 0;
                margin: 0;
                text-align: center;
              }
              .storefront-product-description iframe,
              .storefront-product-description div[data-youtube-video] iframe {
                width: 100%;
                aspect-ratio: 16 / 9;
                height: auto;
                display: block;
                margin: 0;
                border: 0;
              }
              .storefront-product-description blockquote {
                border-left: 4px solid #FF9800;
                padding: 0.5rem 0.9rem 0.5rem calc(1.5rem + 0.9rem);
                margin: 0.75rem 0;
                color: #3E2723;
                font-style: italic;
                background: rgba(255, 152, 0, 0.05);
              }
              .storefront-product-description hr {
                border: 0;
                border-top: 1px solid rgba(62, 39, 35, 0.12);
                margin: 1rem 0;
              }
              /* ── Mobile: all images go edge-to-edge regardless of any desktop resize ── */
              @media (max-width: 639px) {
                .storefront-product-description img {
                  width: 100% !important;
                  max-width: 100% !important;
                  height: auto !important;
                  margin-left: 0 !important;
                  margin-right: 0 !important;
                }
              }
            `}</style>
          </div>
        )}
      </div>

      {checkoutMounted && (
        <Suspense fallback={null}>
          <CheckoutSheet
            open={checkoutOpen}
            onClose={() => setCheckoutOpen(false)}
            items={lineItems}
            currency={CURRENCY_SYMBOL}
            currencyCode={currency.code}
          />
        </Suspense>
      )}

      {/* ── Sticky Mobile Buy Button ── */}
      {showSticky && (
        <div className="fixed bottom-0 left-0 right-0 z-[100] px-5 py-2.5 bg-white/95 backdrop-blur-sm border-t border-[#3E2723]/10 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] md:hidden">
          <button
            type="button"
            onClick={() => {
              setCheckoutMounted(true);
              if (needsOfferChoice) {
                offersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
              }
              ctaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              setTimeout(openCheckout, 550);
            }}
            className="mx-auto max-w-sm w-full bg-[#FF9800] text-white rounded-2xl py-2.5 text-[15px] font-extrabold flex items-center justify-center gap-2 cauri-sticky-cta"
          >
            <ShoppingCart className="w-4 h-4" />
            {needsOfferChoice
              ? 'Choisissez votre offre'
              : <>Commander · {fmtAmount(lineTotal)} {CURRENCY_SYMBOL}</>}
          </button>
          <style>{`
            @keyframes stickyCTAPulse {
              0%, 100% { box-shadow: 0 4px 20px rgba(255,152,0,0.35); }
              50%       { box-shadow: 0 4px 32px rgba(255,152,0,0.65), 0 0 0 6px rgba(255,152,0,0.12); }
            }
            .cauri-sticky-cta { animation: stickyCTAPulse 2.4s ease-in-out infinite; }
          `}</style>
        </div>
      )}
    </div>
  );
}

function TrustBadge({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="bg-white border border-[#3E2723]/10 rounded-lg p-1.5 flex flex-col items-center gap-1 justify-center">
      {icon}
      <div className="text-[10px] sm:text-[11px] font-medium text-[#3E2723] text-center leading-[1.2]">
        {label}
      </div>
    </div>
  );
}
