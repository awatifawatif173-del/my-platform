import { supabase } from './supabase';
import type { Product } from '../components/ProductCard';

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
}

function rowToProduct(r: ProductRow): Product {
  return {
    id: r.seo_slug || r.id,
    name: r.name,
    subtitle: (r.description ?? '').slice(0, 80),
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
  // Try by seo_slug first, then fall back to id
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
  // Read featured_product_ids from store_config, then fetch those products
  const cfg = await supabase
    .from('store_config')
    .select('featured_product_ids')
    .maybeSingle();
  const ids = (cfg.data?.featured_product_ids as string[] | null) ?? [];
  if (ids.length === 0) {
    // Fallback: most recent active products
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
