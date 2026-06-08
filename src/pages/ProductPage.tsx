import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { products } from '../lib/products';
import { ProductTemplate } from '../components/ProductTemplate';
import { fetchStorefrontFullProductBySlug, type StorefrontFullProduct } from '../lib/storefront-products';
import { recordProductView } from '../lib/views';

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();

  const advancedProduct = products.find((p) => p.slug === slug || p.id === slug);

  const [dbProduct, setDbProduct] = useState<StorefrontFullProduct | null>(null);
  const [loading, setLoading] = useState(!advancedProduct);

  useEffect(() => {
    if (advancedProduct || !slug) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchStorefrontFullProductBySlug(slug)
      .then((p) => {
        if (!cancelled) setDbProduct(p);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, advancedProduct]);

  // Record a unique product-page view (per browser) for the conversion rate.
  useEffect(() => {
    const pid = advancedProduct?.id ?? dbProduct?.id;
    if (pid) recordProductView(pid);
  }, [advancedProduct?.id, dbProduct?.id]);

  if (advancedProduct) {
    return <div className="pt-2 pb-8 px-2 sm:px-4"><ProductTemplate product={advancedProduct} /></div>;
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted gap-3">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm font-medium">Chargement…</span>
      </div>
    );
  }

  if (dbProduct) {
    return <div className="pt-2 pb-8 px-2 sm:px-4"><ProductTemplate product={dbProduct as any} /></div>;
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
