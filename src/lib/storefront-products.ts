import { supabase } from './supabase';
import type { Product } from '../components/ProductCard';

// Extended row type with all fields we now persist
interface ProductRow {
  id: string;
  name: string;
  image: string;
  price: number;
  original_price: number | null;
  status: string;
  description: string | null;
  seo_slug: string | null;
  sales: number;
  views: number;
  colors: { name: string; hex: string }[] | null;
  sizes: string[] | null;
  upsells: { label: string; quantity: number; price: number }[] | null;
  download_url: string | null;
}

// Store config row (used by homepage carousel + footer social links)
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
}

function rowToProduct(r: ProductRow): Product {
  return {
    id: r.seo_slug || r.id,
    name: r.name,
    subtitle: r.description
      ? r.description.replace(/<[^>]*>/g, '').slice(0, 80)   // strip HTML tags
      : '',
    price: r.price,
    originalPrice: r.original_price ?? undefined,
    image: r.image,
    rating: 4.8,
    reviewCount: r.sales || 0,
  };
}

export async function fetchStorefrontProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[storefront] fetchProducts', error);
    return [];
  }
  return (data as ProductRow[]).map(rowToProduct);
}

export async function fetchStorefrontProductBySlug(slug: string): Promise<Product | null> {
  let res = await supabase
    .from('products')
    .select('*')
    .eq('seo_slug', slug)
    .eq('status', 'active')
    .maybeSingle();
  if (!res.data) {
    res = await supabase
      .from('products')
      .select('*')
      .eq('id', slug)
      .eq('status', 'active')
      .maybeSingle();
  }
  if (res.error || !res.data) return null;
  return rowToProduct(res.data as ProductRow);
}

export async function fetchFeaturedProducts(): Promise<Product[]> {
  const cfg = await supabase
    .from('store_config')
    .select('featured_product_ids')
    .maybeSingle();
  const ids = (cfg.data?.featured_product_ids as string[] | null) ?? [];
  if (ids.length === 0) {
    return fetchStorefrontProducts().then((all) => all.slice(0, 6));
  }
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .in('id', ids)
    .eq('status', 'active');
  if (error || !data) return fetchStorefrontProducts().then((all) => all.slice(0, 6));
  return (data as ProductRow[]).map(rowToProduct);
}

export async function fetchStoreConfig(): Promise<StoreConfigRow | null> {
  const { data, error } = await supabase
    .from('store_config')
    .select('*')
    .maybeSingle();
  if (error || !data) return null;
  return {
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
  };
}
