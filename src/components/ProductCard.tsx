import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  price: number;        // en FCFA
  originalPrice?: number;
  image: string;
  badge?: string;       // ex: "Bestseller", "Nouveau"
  rating: number;       // ex: 4.9
  reviewCount: number;
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <div className="group bg-white rounded-2xl border border-border overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1 flex flex-col">

      {/* Image produit */}
      <div className="relative aspect-square bg-cauri-cream overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
        />
        {/* Badge (Bestseller, Nouveau, etc.) */}
        {product.badge && (
          <span className="absolute top-2 left-2 bg-secondary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            {product.badge}
          </span>
        )}
        {/* Badge réduction */}
        {product.originalPrice && (
          <span className="absolute top-2 right-2 bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            -{Math.round((1 - product.price / product.originalPrice) * 100)}%
          </span>
        )}
      </div>

      {/* Infos produit */}
      <div className="p-3 sm:p-4 flex flex-col flex-1">
        <h3 className="font-bold text-foreground text-sm sm:text-base leading-tight mb-0.5">
          {product.name}
        </h3>
        <p className="text-muted text-xs sm:text-sm mb-3 flex-1">
          {product.subtitle}
        </p>

        {/* Étoiles + avis */}
        <div className="flex items-center gap-1 mb-3">
          <div className="flex">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3 h-3 ${i < Math.floor(product.rating) ? 'text-gold fill-gold' : 'text-border'} shrink-0`}
              />
            ))}
          </div>
          <span className="text-xs text-muted ml-1">
            {product.rating} ({product.reviewCount})
          </span>
        </div>

        {/* Prix */}
        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-primary font-extrabold text-lg sm:text-xl">
            {product.price.toLocaleString('fr-FR')} FCFA
          </span>
          {product.originalPrice && (
            <span className="text-muted line-through text-sm">
              {product.originalPrice.toLocaleString('fr-FR')} FCFA
            </span>
          )}
        </div>

        {/* Bouton Commander */}
        <Link
          to={`/products/${product.id}`}
          className="block w-full bg-primary hover:bg-primary/90 text-white font-bold py-2.5 px-4 rounded-xl text-sm text-center transition-all hover:scale-[1.02] active:scale-95"
        >
          Commander maintenant
        </Link>
      </div>

    </div>
  );
}
