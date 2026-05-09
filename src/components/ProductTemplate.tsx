import type { ReactNode, FC } from 'react';
import { useMemo, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, BadgeCheck, ShoppingCart, Minus, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { CheckoutSheet, type CheckoutLineItem } from './CheckoutSheet';
import { fallbackImage, formatFcfa } from '../lib/format';

/**
 * The Product type can come from either lib/products.ts (advanced product)
 * or data.ts (basic product). We accept both shapes via a normalizer.
 */
interface AnyProduct {
  id: string;
  slug?: string;
  // Advanced product fields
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
  // Basic product fields (from data.ts)
  name?: string;
  subtitle?: string;
  price?: number;
  originalPrice?: number;
  image?: string;
  rating?: number;
}

interface NormalizedOffer {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  originalPrice?: number;
  savings: number;
  badge?: string;
}

interface NormalizedProduct {
  id: string;
  name: string;
  subtitle: string;
  reviewCount: number;
  rating: number;
  images: string[];
  offers: NormalizedOffer[];
}

function normalize(product: AnyProduct | undefined): NormalizedProduct {
  const id = product?.id ?? 'unknown';
  const name = product?.nameFr ?? product?.name ?? 'Produit Premium';
  const subtitle =
    product?.heroSubheadline ??
    product?.subtitle ??
    'Hydratation profonde · Formule premium · Paiement à la livraison';
  const reviewCount = product?.reviewCount ?? 247;
  const rating = product?.rating ?? 4.8;

  // Build a 4-image gallery: hero/image first, then warm fallbacks.
  const main = product?.heroImage ?? product?.image ?? fallbackImage(id, 0);
  const images = [
    main,
    fallbackImage(id, 1),
    fallbackImage(id, 2),
    fallbackImage(id, 3),
  ];

  // Real offers if present, otherwise sensible defaults derived from price.
  let offers: NormalizedOffer[];
  if (product?.offers && product.offers.length > 0) {
    offers = product.offers.map((o) => ({
      id: o.id,
      title: o.name,
      subtitle: o.desc,
      price: o.price,
      originalPrice: o.originalPrice,
      savings: o.savings,
      badge: o.badge,
    }));
  } else {
    const base = product?.price ?? 15000;
    const orig = product?.originalPrice ?? Math.round(base * 1.6);
    offers = [
      {
        id: 'offer-1',
        title: '1 Unité',
        subtitle: 'Découverte · 1 mois',
        price: base,
        originalPrice: orig,
        savings: orig - base,
      },
      {
        id: 'offer-2',
        title: '2 Unités',
        subtitle: 'Le plus populaire · 2 mois',
        price: Math.round(base * 1.66),
        originalPrice: orig * 2,
        savings: orig * 2 - Math.round(base * 1.66),
        badge: 'Le plus choisi',
      },
      {
        id: 'offer-3',
        title: '3 Unités',
        subtitle: 'Meilleure valeur · 3 mois + cadeau',
        price: Math.round(base * 2.33),
        originalPrice: orig * 3,
        savings: orig * 3 - Math.round(base * 2.33),
        badge: 'Meilleure économie',
      },
    ];
  }

  return { id, name, subtitle, reviewCount, rating, images, offers };
}

/* ──────────────────────────────────────────────────
   Main template
   ────────────────────────────────────────────────── */

export function ProductTemplate({ product }: { product?: AnyProduct }) {
  const data = useMemo(() => normalize(product), [product]);

  const [activeImage, setActiveImage] = useState(0);
  const thumbTrackRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const goToImage = useCallback((idx: number) => {
    const next = ((idx % data.images.length) + data.images.length) % data.images.length;
    setActiveImage(next);
    // scroll thumb into view
    const track = thumbTrackRef.current;
    if (track) {
      const thumb = track.children[next] as HTMLElement | undefined;
      thumb?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [data.images.length]);

  const [selectedOfferId, setSelectedOfferId] = useState<string>(() => {
    const preferred = data.offers.find((o) => o.badge === 'Le plus choisi');
    return preferred?.id ?? data.offers[1]?.id ?? data.offers[0].id;
  });
  const [quantity, setQuantity] = useState(1);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const selectedOffer =
    data.offers.find((o) => o.id === selectedOfferId) ?? data.offers[0];
  const lineTotal = selectedOffer.price * quantity;
  const discountPct = selectedOffer.originalPrice
    ? Math.round(((selectedOffer.originalPrice - selectedOffer.price) / selectedOffer.originalPrice) * 100)
    : 40;

  const lineItems: CheckoutLineItem[] = [
    {
      id: `${data.id}-${selectedOffer.id}`,
      name: `${data.name} — ${selectedOffer.title}`,
      unitPrice: selectedOffer.price,
      quantity,
      image: data.images[activeImage],
    },
  ];

  return (
    <div className="bg-[#F9F6F0] rounded-[16px] p-0 font-sans text-[#3E2723] overflow-hidden w-full max-w-6xl mx-auto">
      <div className="px-3.5 pt-3 pb-4.5 max-w-5xl mx-auto">
        {/* Main grid */}
        <div className="grid grid-cols-1 md:grid-cols-[0.95fr_1fr] gap-4 md:gap-6 lg:gap-8 mt-2">

          {/* ── LEFT: Gallery ────────────────────────────── */}
          <div className="w-full mx-auto md:max-w-full">
            {/* Main image with arrows + swipe */}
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

              {data.images.map((src, i) => (
                <img
                  key={`${src}-${i}`}
                  src={src}
                  alt={`${data.name} — vue ${i + 1}`}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className={[
                    'absolute inset-0 w-full h-full object-cover transition-opacity duration-400',
                    i === activeImage ? 'opacity-100' : 'opacity-0',
                  ].join(' ')}
                />
              ))}

              {/* Prev arrow */}
              <button
                type="button"
                aria-label="Image précédente"
                onClick={() => goToImage(activeImage - 1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 backdrop-blur-sm border border-black/10 flex items-center justify-center shadow-md text-[#3E2723] hover:bg-white hover:scale-110 active:scale-95 transition-all duration-200 opacity-0 group-hover:opacity-100"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {/* Next arrow */}
              <button
                type="button"
                aria-label="Image suivante"
                onClick={() => goToImage(activeImage + 1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 backdrop-blur-sm border border-black/10 flex items-center justify-center shadow-md text-[#3E2723] hover:bg-white hover:scale-110 active:scale-95 transition-all duration-200 opacity-0 group-hover:opacity-100"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Dot indicator */}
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
            </div>

            {/* Thumbnails — horizontal scroll, overflow hidden */}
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
                    <img
                      src={src}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── RIGHT: Info ─────────────────────────────── */}
          <div className="flex flex-col gap-2.5 min-w-0 w-full mx-auto md:max-w-full">

            {/* Status badges */}
            <div className="flex gap-1.5 items-center flex-wrap">
              <span className="text-[11px] font-medium text-[#3E2723] bg-[#3E2723]/10 px-2 py-1 rounded-full inline-flex items-center gap-1">
                <BadgeCheck className="w-3 h-3 text-[#FF9800]" />
                Authentique
              </span>
              <span className="text-[11px] font-medium text-white bg-[#FF9800] px-2 py-1 rounded-full">Offre 48h</span>
            </div>

            {/* Title */}
            <div>
              <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-medium text-[#3E2723] m-0 leading-[1.2]">
                {data.name}
              </h1>
              <p className="text-xs sm:text-sm text-[#3E2723]/70 mt-1 leading-[1.5]">
                {data.subtitle}
              </p>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#3E2723]">
              <span className="text-[#FF9800] text-[13px] tracking-widest" aria-hidden="true">★★★★★</span>
              <span className="font-medium">{data.rating}</span>
              <span className="text-[#3E2723]/60">· {data.reviewCount} avis vérifiés</span>
            </div>

            <div className="text-[11px] sm:text-xs font-medium text-[#3E2723]/70 tracking-wide mt-0.5">
              Choisissez votre offre :
            </div>

            {/* Bundle options — real radio behaviour */}
            <div className="flex flex-col gap-2" role="radiogroup" aria-label="Choisir la quantité">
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
                      'relative rounded-[14px] p-2.5 flex items-center gap-2.5 cursor-pointer text-left transition-all duration-200',
                      isSelected
                        ? 'bg-[#FF9800]/10 border-2 border-[#3E2723] shadow-sm'
                        : 'bg-white border border-[#3E2723]/15 hover:border-[#FF9800]/40 hover:bg-[#FF9800]/5',
                    ].join(' ')}
                  >
                    {offer.badge && (
                      <span className="absolute -top-2.5 right-3 bg-[#FF9800] text-white text-[10px] sm:text-[11px] font-medium px-2 py-[2px] rounded-full z-10 leading-none shadow-sm">
                        {offer.badge}
                      </span>
                    )}
                    <span
                      className={[
                        'w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center transition-colors',
                        isSelected ? 'border-2 border-[#FF9800]' : 'border-[1.5px] border-[#3E2723]/30',
                      ].join(' ')}
                    >
                      {isSelected && <span className="w-2 h-2 rounded-full bg-[#FF9800]" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] sm:text-sm font-medium text-[#3E2723] leading-tight">{offer.title}</span>
                      <span className="block text-[11px] sm:text-xs text-[#3E2723]/70 truncate leading-tight">{offer.subtitle}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-[14px] sm:text-[15px] font-medium text-[#3E2723] leading-none mb-1">
                        {formatFcfa(offer.price)} <span className="text-[10px] sm:text-[11px] text-[#3E2723]/60">FCFA</span>
                      </span>
                      <span className="block text-[11px] sm:text-xs font-medium text-[#2E7D32] leading-none">
                        Économisez {formatFcfa(offer.savings)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quantity & CTA */}
            <div className="flex gap-2 items-stretch mt-1">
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
                onClick={() => setCheckoutOpen(true)}
                className="flex-1 bg-[#FF9800] text-white border-none rounded-xl py-2.5 px-3 text-[13px] sm:text-sm font-medium cursor-pointer flex items-center justify-center gap-1.5 hover:bg-[#E68A00] active:scale-[0.99] transition shadow-sm shadow-[#FF9800]/30"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Commander · {formatFcfa(lineTotal)} FCFA
              </button>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-1.5 mt-1">
              <TrustBadge icon={<ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF9800]" />} label="Paiement à la livraison" />
              <TrustBadge icon={<Truck className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF9800]" />} label="Livraison 24-72h" />
              <TrustBadge icon={<BadgeCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF9800]" />} label="Garantie satisfaction" />
            </div>
          </div>
        </div>

        {/* Description placeholder block */}
        <div className="mt-4 sm:mt-6 mb-4 border-[1.5px] border-dashed border-[#3E2723]/20 rounded-[14px] py-6 px-3.5 text-center bg-[#3E2723]/[0.02]">
          <div className="text-xs sm:text-sm font-medium text-[#3E2723]/70 tracking-wide">↓ Section description & landing page</div>
          <div className="text-[11px] sm:text-xs text-[#3E2723]/50 mt-1">Réservé · à construire séparément</div>
        </div>
      </div>

      {/* Checkout sheet */}
      <CheckoutSheet
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={lineItems}
      />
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
