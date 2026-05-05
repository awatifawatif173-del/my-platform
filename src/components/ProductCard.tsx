import React from 'react';
import { Link } from 'react-router-dom';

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
    <Link 
      to={`/products/${product.id}`} 
      className="group block rounded-[2rem] p-3 sm:p-4 bg-[#F9F6F0] relative overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] hover:bg-[#3E2723] hover:shadow-[0_20px_50px_rgba(62,39,35,0.3)] hover:-translate-y-1"
    >
      {/* ── IMAGE AREA ── */}
      <div className="relative aspect-square w-full rounded-3xl overflow-hidden bg-white">
        <img
          src={product.image}
          alt={product.name}
          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-700 ease-out"
        />
        
        {/* Price Tag (Top Right) */}
        <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm text-[#3E2723] px-3 py-1.5 rounded-full font-black text-xs sm:text-sm shadow-sm z-10 transition-colors duration-500">
          {product.price.toLocaleString('fr-FR')} FCFA
        </div>

        {/* Curved / Soft Overlapping Banner (Bottom) */}
        <div className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 w-[85%] max-w-[200px] bg-white/90 backdrop-blur-md text-center py-2 sm:py-2.5 rounded-[1.25rem] font-bold text-[10px] sm:text-[11px] text-[#3E2723] shadow-sm group-hover:bg-[#FF9800] group-hover:text-white transition-colors duration-500 z-10">
          Livraison Gratuite
        </div>
      </div>

      {/* ── DETAILS AREA ── */}
      <div className="mt-4 sm:mt-5 px-1 sm:px-2 flex flex-col gap-3">
        {/* Title */}
        <h3 className="text-base sm:text-lg font-bold text-[#3E2723] group-hover:text-[#F9F6F0] transition-colors duration-500 leading-tight">
          {product.name}
        </h3>

        {/* Action & Mini Tags Row */}
        <div className="flex items-end justify-between gap-2 mt-1">
          {/* Tags */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[9px] sm:text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#3E2723]/10 text-[#3E2723] group-hover:bg-white/20 group-hover:text-white transition-colors duration-500 whitespace-nowrap">
              Premium
            </span>
            <span className="hidden sm:inline-block text-[9px] sm:text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#3E2723]/10 text-[#3E2723] group-hover:bg-white/20 group-hover:text-white transition-colors duration-500 whitespace-nowrap">
              Garanti
            </span>
            {product.badge && (
              <span className="text-[9px] sm:text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#3E2723]/10 text-[#3E2723] group-hover:bg-white/20 group-hover:text-white transition-colors duration-500 whitespace-nowrap">
                {product.badge}
              </span>
            )}
          </div>

          {/* Action Link */}
          <span className="text-xs sm:text-sm font-bold text-[#3E2723] group-hover:text-white transition-colors duration-500 whitespace-nowrap shrink-0">
            <span className="hidden sm:inline">Commander</span>
            <span className="sm:hidden">Acheter</span> ↗
          </span>
        </div>
      </div>
    </Link>
  );
}
