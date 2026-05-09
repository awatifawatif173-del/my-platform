import { useState, useEffect } from 'react';
import { ProductCard } from '../components/ProductCard';
import { fetchStorefrontProducts } from '../lib/storefront-products';
import type { Product } from '../components/ProductCard';
import { productsList } from '../data';

export function CollectionsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStorefrontProducts()
      .then((data) => {
        // Fall back to hardcoded list only if DB has no products
        setProducts(data.length > 0 ? data : productsList);
        setLoading(false);
      })
      .catch(() => {
        setProducts(productsList);
        setLoading(false);
      });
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
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="aspect-[3/4] rounded-2xl bg-border animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
