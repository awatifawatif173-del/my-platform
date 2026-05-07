import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { products } from '../lib/products';
import { ProductTemplate } from '../components/ProductTemplate';
import { fetchStorefrontProductBySlug } from '../lib/storefront-products';
import type { Product } from '../components/ProductCard';

export function ProductPage() {
  const { slug } = useParams();

  // Cherche dans les produits avancés (lib/products.ts) — local catalog of richly-templated products
  const advancedProduct = products.find((p) => p.slug === slug || p.id === slug);

  const [basicProduct, setBasicProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(!advancedProduct);

  useEffect(() => {
    if (advancedProduct || !slug) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchStorefrontProductBySlug(slug)
      .then((p) => {
        if (!cancelled) setBasicProduct(p);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, advancedProduct]);

  if (advancedProduct) {
    return (
      <div className="pt-2 pb-8 px-2 sm:px-4">
        <ProductTemplate product={advancedProduct} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted gap-3">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm font-medium">Chargement…</span>
      </div>
    );
  }

  if (basicProduct) {
    return (
      <div className="pt-2 pb-8 px-2 sm:px-4">
        <ProductTemplate product={basicProduct as any} />
      </div>
    );
  }

  // Fallback si rien n'est trouvé
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-3xl font-extrabold text-foreground mb-4">Produit introuvable</h1>
      <p className="text-muted mb-8">Le produit que vous cherchez n'existe pas ou n'est plus disponible.</p>
      <a href="/collections" className="bg-primary text-white font-bold py-3 px-8 rounded-xl">Retour à la boutique</a>
    </div>
  );
}
