import React from 'react';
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

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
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
      <div className="p-3 sm:p-4 flex flex-col flex-1 gap-3">
        <div className="flex flex-col gap-1.5 flex-1">
          <div className="flex flex-col min-w-0">
            <h3 className="font-extrabold text-foreground text-[13px] sm:text-[14px] leading-snug">
              {product.name}
            </h3>
            <p className="text-muted text-[11px] font-medium mt-0.5 line-clamp-1">
              {product.subtitle}
            </p>
          </div>
          
          <div className="flex items-center gap-1 mt-auto">
            <div className="flex items-center gap-0.5 bg-amber-50/80 border border-amber-100 rounded px-1.5 py-0.5">
              <Star className="w-2.5 h-2.5 text-gold fill-gold" />
              <span className="text-[10px] font-bold text-amber-700">
                {product.rating}
              </span>
            </div>
            <span className="text-[9px] text-muted font-medium">({product.reviewCount})</span>
          </div>
        </div>

        {/* Action / Price Row */}
        <div className="flex flex-col gap-2 border-t border-border/50 pt-2.5 sm:pt-3">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-foreground font-black text-[13px] sm:text-[14px] leading-none whitespace-nowrap">
              {product.price.toLocaleString('fr-FR')} FCFA
            </span>
            {product.originalPrice && (
              <span className="text-muted decoration-red-500 line-through text-[10px] sm:text-[11px] leading-none font-medium whitespace-nowrap">
                {product.originalPrice.toLocaleString('fr-FR')} FCFA
              </span>
            )}
          </div>

          <Link
            to={`/products/${product.id}`}
            className="flex items-center justify-center w-[80%] mx-auto bg-primary hover:bg-foreground active:bg-foreground text-white font-bold py-2 rounded-lg text-[11px] uppercase tracking-wide transition-colors duration-300 active:scale-95 shadow-sm"
          >
            Commander
          </Link>
        </div>
      </div>

    </div>
  );
}
