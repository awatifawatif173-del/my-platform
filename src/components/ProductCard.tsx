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
      <div className="p-3 flex flex-col flex-1 justify-between gap-2">
        <div className="flex flex-col">
          {/* Title & Reviews inline to save space */}
          <div className="flex justify-between items-start gap-2">
            <div className="flex flex-col min-w-0">
              <h3 className="font-extrabold text-foreground text-[14px] leading-tight line-clamp-1">
                {product.name}
              </h3>
              <p className="text-muted text-[11px] line-clamp-1 font-medium mt-0.5">
                {product.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-0.5 bg-amber-50/80 rounded px-1.5 py-0.5 shrink-0">
              <Star className="w-2.5 h-2.5 text-gold fill-gold" />
              <span className="text-[10px] font-bold text-amber-700">
                {product.rating}
              </span>
            </div>
          </div>
        </div>

        {/* Action / Price Row */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40 mt-auto">
          <div className="flex flex-col min-w-0">
            <span className="text-primary font-extrabold text-[14px] sm:text-[15px] leading-none">
              {product.price.toLocaleString('fr-FR')} FCFA
            </span>
            {product.originalPrice && (
              <span className="text-muted line-through text-[10px] leading-none font-medium mt-1">
                {product.originalPrice.toLocaleString('fr-FR')} FCFA
              </span>
            )}
          </div>

          <Link
            to={`/products/${product.id}`}
            className="flex items-center justify-center shrink-0 bg-primary hover:bg-foreground active:bg-foreground text-white font-bold py-1.5 px-3 rounded-lg text-[10px] uppercase tracking-wide transition-colors duration-300 active:scale-95"
          >
            Commander
          </Link>
        </div>
      </div>

    </div>
  );
}
