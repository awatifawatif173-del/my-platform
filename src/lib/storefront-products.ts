import { supabase } from './supabase';
import { setCarrierWebhooks } from './sheetSync';
import type { Product } from '../components/ProductCard';

interface ProductRow {
  id: string;
  sku: string | null;
  name: string;
  image: string;
  images: string[] | null;
  price: number;
  original_price: number | null;
  status: string;
  description: string | null;
  seo_slug: string | null;
  sales: number;
  views: number;
  type: 'physical' | 'digital' | null;
  colors: { name: string; hex: string }[] | null;
  sizes: string[] | null;
  size_skus: Record<string, string> | null;
  upsells: { label: string; quantity: number; price: number; unit?: string; comparePrice?: number }[] | null;
  download_url: string | null;
  country: string | null;
  seller: string | null;
  owner: string | null;
  carrier: string | null;
  hide_nav: boolean | null;
}

export interface StoreConfigRow {
  store_name: string;
  store_desc: string;
  logo_url: string;
  whatsapp: string;
  instagram: string;
  email: string;
  hero_title: string;
  hero_subtitle: string;
  desktop_slider_images: string[];
  mobile_slider_images: string[];
  featured_product_ids: string[];
  /** Per-carrier Google-Sheet webhook URLs { carrier_slug: url }. */
  carrier_webhooks: Record<string, string>;
}

export interface StorefrontFullProduct {
  id: string;
  sku: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  image: string;
  images: string[];
  price: number;
  originalPrice?: number;
  reviewCount: number;
  rating: number;
  type: 'physical' | 'digital';
  colors: { name: string; hex: string }[];
  sizes: string[];
  /** Per-size SKU map — overrides the product SKU when the chosen size has one. */
  sizeSkus: Record<string, string>;
  upsells: { label: string; quantity: number; price: number; unit?: string; comparePrice?: number }[];
  download_url: string;
  /** ISO country code set on the product → order COUNTRY CODE. */
  country: string;
  /** Seller account set on the product → forwarded in the order payload. Default 'us'. */
  seller: string;
  /** Admin workspace owner (ismail/simo/younes) — written on the order so
   *  the right seller sees it in their dashboard. */
  owner: string;
  /** Carrier slug that fulfils this product's orders (drives the COD sync). */
  carrier: string;
  /** Hide the top nav on this product page (focused, ad-style landing). */
  hideNav: boolean;
}

/**
 * Columns needed to render a product *card* in a list. We deliberately omit the
 * (potentially huge) HTML `description`, `images`, `colors`, etc. so collection
 * and home grids download kilobytes instead of megabytes — critical on weak
 * connections. The full record is fetched lazily on the product page.
 */
const LIST_COLUMNS = 'id,name,image,price,original_price,sales,seo_slug';

function rowToProduct(r: ProductRow): Product {
  return {
    id: r.seo_slug || r.id,
    name: r.name,
    subtitle: r.description
      ? r.description.replace(/<[^>]*>/g, '').slice(0, 80)
      : '',
    price: r.price,
    originalPrice: r.original_price ?? undefined,
    image: r.image,
    rating: 4.8,
    reviewCount: r.sales || 0,
  };
}

function rowToFullProduct(r: ProductRow): StorefrontFullProduct {
  return {
    id: r.id,
    sku: r.sku ?? '',
    slug: r.seo_slug || r.id,
    name: r.name,
    subtitle: r.description
      ? r.description.replace(/<[^>]*>/g, '').slice(0, 120)
      : '',
    description: r.description ?? '',
    image: r.image,
    images: Array.isArray(r.images) ? r.images.filter(Boolean) : [],
    price: r.price,
    originalPrice: r.original_price ?? undefined,
    reviewCount: r.sales || 0,
    rating: 4.8,
    type: r.type ?? 'physical',
    colors: Array.isArray(r.colors) ? r.colors : [],
    sizes: Array.isArray(r.sizes) ? r.sizes : [],
    sizeSkus: (r.size_skus && typeof r.size_skus === 'object') ? r.size_skus : {},
    upsells: Array.isArray(r.upsells) ? r.upsells : [],
    download_url: r.download_url ?? '',
    country: r.country ?? '',
    seller: r.seller ?? 'us',
    owner: r.owner ?? 'ismail',
    carrier: r.carrier ?? '',
    hideNav: r.hide_nav ?? false,
  };
}

// ──────────────────────────────────────────────────────────────
// Lightweight in-memory caches (per page-load) to make repeat
// navigations and product prefetch instant. Short TTL keeps data fresh.
// ──────────────────────────────────────────────────────────────
const TTL_MS = 60_000;
type Cached<T> = { data: T; ts: number };
const fresh = (c: Cached<unknown> | undefined): boolean => !!c && Date.now() - c.ts < TTL_MS;

let listCache: Cached<Product[]> | undefined;
let storeConfigCache: Cached<StoreConfigRow | null> | undefined;
let featuredCache: Cached<Product[]> | undefined;
const fullProductCache = new Map<string, StorefrontFullProduct | null>();
const inflightFull = new Map<string, Promise<StorefrontFullProduct | null>>();

export async function fetchStorefrontProducts(): Promise<Product[]> {
  if (fresh(listCache)) return listCache!.data;
  const { data, error } = await supabase
    .from('products')
    .select(LIST_COLUMNS)
    .eq('status', 'active')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[storefront] fetchProducts', error);
    return listCache?.data ?? [];
  }
  const mapped = (data as ProductRow[]).map(rowToProduct);
  listCache = { data: mapped, ts: Date.now() };
  return mapped;
}

export async function fetchStorefrontProductBySlug(slug: string): Promise<Product | null> {
  const full = await fetchStorefrontFullProductBySlug(slug);
  if (!full) return null;
  return {
    id: full.slug,
    name: full.name,
    subtitle: full.subtitle.slice(0, 80),
    price: full.price,
    originalPrice: full.originalPrice,
    image: full.image,
    rating: full.rating,
    reviewCount: full.reviewCount,
  };
}

export async function fetchStorefrontFullProductBySlug(slug: string): Promise<StorefrontFullProduct | null> {
  if (fullProductCache.has(slug)) return fullProductCache.get(slug)!;
  const existing = inflightFull.get(slug);
  if (existing) return existing;

  const promise = (async () => {
    // Match by SEO slug first (the common case). Only fall back to matching by
    // raw id when nothing was found — this avoids comparing a non-uuid slug
    // against a uuid `id` column, which Postgres would reject.
    let res = await supabase
      .from('products')
      .select('*')
      .eq('seo_slug', slug)
      .eq('status', 'active')
      .maybeSingle();
    if (!res.data && !res.error) {
      res = await supabase
        .from('products')
        .select('*')
        .eq('id', slug)
        .eq('status', 'active')
        .maybeSingle();
    }
    const result = res.data ? rowToFullProduct(res.data as ProductRow) : null;
    fullProductCache.set(slug, result);
    inflightFull.delete(slug);
    return result;
  })();

  inflightFull.set(slug, promise);
  return promise;
}

/** Warm the cache for a product so navigating to it is instant. Fire-and-forget. */
export function prefetchProduct(slug: string): void {
  if (!slug || fullProductCache.has(slug) || inflightFull.has(slug)) return;
  void fetchStorefrontFullProductBySlug(slug).catch(() => {});
}

export async function fetchFeaturedProducts(): Promise<Product[]> {
  if (fresh(featuredCache)) return featuredCache!.data;
  const cfg = await fetchStoreConfig();
  const ids = cfg?.featured_product_ids ?? [];
  let result: Product[];
  if (ids.length === 0) {
    result = (await fetchStorefrontProducts()).slice(0, 6);
  } else {
    const { data, error } = await supabase
      .from('products')
      .select(LIST_COLUMNS)
      .in('id', ids)
      .eq('status', 'active');
    result = error || !data
      ? (await fetchStorefrontProducts()).slice(0, 6)
      : (data as ProductRow[]).map(rowToProduct);
  }
  featuredCache = { data: result, ts: Date.now() };
  return result;
}

export async function fetchStoreConfig(): Promise<StoreConfigRow | null> {
  if (fresh(storeConfigCache)) return storeConfigCache!.data;
  const { data, error } = await supabase
    .from('store_config')
    .select('*')
    .maybeSingle();
  if (error || !data) {
    return storeConfigCache?.data ?? null;
  }
  const cfg: StoreConfigRow = {
    store_name: data.store_name ?? 'Cauri Shop',
    store_desc: data.store_desc ?? '',
    logo_url: data.logo_url ?? '',
    whatsapp: data.whatsapp ?? '',
    instagram: data.instagram ?? '',
    email: data.email ?? '',
    hero_title: data.hero_title ?? '',
    hero_subtitle: data.hero_subtitle ?? '',
    desktop_slider_images: Array.isArray(data.desktop_slider_images) ? data.desktop_slider_images : [],
    mobile_slider_images: Array.isArray(data.mobile_slider_images) ? data.mobile_slider_images
      : Array.isArray(data.hero_images) ? data.hero_images : [],
    featured_product_ids: Array.isArray(data.featured_product_ids) ? data.featured_product_ids : [],
    carrier_webhooks: (data.carrier_webhooks && typeof data.carrier_webhooks === 'object') ? data.carrier_webhooks : {},
  };
  storeConfigCache = { data: cfg, ts: Date.now() };
  // Feed the per-carrier sheet URLs to the order-sync router so each carrier's
  // orders land in its own sheet.
  setCarrierWebhooks(cfg.carrier_webhooks);
  return cfg;
}
