import { useEffect, useState } from 'react';
import { ProductCard, type Product } from '../components/ProductCard';
import { fetchStorefrontProducts } from '../lib/storefront-products';
import { productsList } from '../data';

export function CollectionsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchStorefrontProducts()
      .then((items) => {
        if (!cancelled) setProducts(items.length > 0 ? items : productsList);
      })
      .catch(() => {
        if (!cancelled) setProducts(productsList);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <div className="bg-cauri-cream border-b border-border py-6 sm:py-10">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-secondary text-[10px] sm:text-sm font-bold uppercase tracking-widest">
            Toute la boutique
          </span>
          <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-foreground mt-1 sm:mt-2">
            Notre Sélection Premium
          </h1>
          <p className="text-muted mt-2 sm:mt-3 text-xs sm:text-base max-w-lg mx-auto leading-relaxed">
            Chaque produit est certifié authentique, testé et garanti.
            Paiement à la livraison sur tous les articles.
          </p>
        </div>
      </div>

      <section className="py-8">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={`skeleton-${i}`}
                    className="border border-gray-200 rounded-[14px] bg-white p-1.5 flex flex-col h-full animate-pulse"
                  >
                    <div className="aspect-square w-full rounded-lg bg-gray-200 mb-1.5" />
                    <div className="h-3 bg-gray-200 rounded mb-1" />
                    <div className="h-2 bg-gray-100 rounded mb-1.5 w-3/4" />
                    <div className="h-2 bg-gray-100 rounded w-1/2 mt-auto mb-1" />
                    <div className="h-6 bg-gray-200 rounded-[8px]" />
                  </div>
                ))
              : products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
          </div>

          {!loading && products.length === 0 && (
            <p className="text-center text-muted text-sm py-12">
              Aucun produit disponible pour le moment.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
