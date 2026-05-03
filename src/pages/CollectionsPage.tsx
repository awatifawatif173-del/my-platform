import { ProductCard } from '../components/ProductCard';
import { productsList } from '../data';

export function CollectionsPage() {
  return (
    <div>
      {/* En-tête de page */}
      <div className="bg-cauri-cream border-b border-border py-10 sm:py-14">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-secondary text-sm font-bold uppercase tracking-widest">
            Toute la boutique
          </span>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground mt-2">
            Notre Sélection Premium
          </h1>
          <p className="text-muted mt-3 text-sm sm:text-base max-w-lg mx-auto">
            Chaque produit est certifié authentique, testé et garanti. 
            Paiement à la livraison sur tous les articles.
          </p>
        </div>
      </div>

      {/* Grille de tous les produits */}
      <section className="py-12 sm:py-16">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {productsList.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
