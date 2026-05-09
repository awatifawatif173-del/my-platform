import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { products } from '../lib/products';
import { productsList } from '../data';
import { ProductTemplate } from '../components/ProductTemplate';
import { fetchStorefrontProductBySlug } from '../lib/storefront-products';
import type { Product } from '../components/ProductCard';

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const [dbProduct, setDbProduct] = useState<Product | null | undefined>(undefined); // undefined = loading

  useEffect(() => {
    if (!slug) { setDbProduct(null); return; }
    fetchStorefrontProductBySlug(slug)
      .then(setDbProduct)
      .catch(() => setDbProduct(null));
  }, [slug]);

  // While loading from Supabase, check static data first (instant render)
  const advancedProduct = products.find((p) => p.slug === slug || p.id === slug);
  const basicProduct = productsList.find((p) => p.id === slug);

  // Supabase product takes priority once loaded
  if (dbProduct !== undefined) {
    if (dbProduct) {
      return (
        <div className="pt-2 pb-8 px-2 sm:px-4">
          <ProductTemplate product={dbProduct as any} />
        </div>
      );
    }
    // Not found in DB — try static sources
    if (advancedProduct) {
      return <div className="pt-2 pb-8 px-2 sm:px-4"><ProductTemplate product={advancedProduct} /></div>;
    }
    if (basicProduct) {
      return <div className="pt-2 pb-8 px-2 sm:px-4"><ProductTemplate product={basicProduct as any} /></div>;
    }
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center px-4">
        <h1 className="text-3xl font-extrabold text-foreground mb-4">Produit introuvable</h1>
        <p className="text-muted mb-8">Ce produit n'existe pas ou n'est plus disponible.</p>
        <a href="/collections" className="bg-primary text-white font-bold py-3 px-8 rounded-xl">
          Retour à la boutique
        </a>
      </div>
    );
  }

  // Still loading — show static instantly if available, otherwise skeleton
  if (advancedProduct) {
    return <div className="pt-2 pb-8 px-2 sm:px-4"><ProductTemplate product={advancedProduct} /></div>;
  }
  if (basicProduct) {
    return <div className="pt-2 pb-8 px-2 sm:px-4"><ProductTemplate product={basicProduct as any} /></div>;
  }
  return <div className="min-h-[60vh] animate-pulse bg-cauri-cream" />;
}
