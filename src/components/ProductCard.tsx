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
      className="group border border-gray-200 rounded-[14px] bg-white p-1.5 flex flex-col h-full relative cursor-pointer hover:scale-[1.03] hover:shadow-[0_10px_20px_rgba(0,0,0,0.08)] hover:border-[#FF9800] transition-all duration-300 ease-out"
    >
      {/* ── IMAGE AREA ── */}
      <img
        src={product.image}
        alt={product.name}
        className="aspect-square w-full rounded-lg object-cover mb-1.5"
      />

      {/* ── DETAILS AREA ── */}
      <h3 className="text-[10px] sm:text-xs font-extrabold text-[#3E2723] line-clamp-1 leading-tight mb-0.5">
        {product.name}
      </h3>
      
      <p className="text-[8px] sm:text-[10px] text-gray-500 line-clamp-2 leading-tight mb-1.5 flex-grow">
        {product.subtitle}
      </p>

      {/* ── 3-Part Data Row (Rating & Pricing) ── */}
      <div className="flex items-center justify-between w-full border-t border-b border-gray-100 py-1 mb-1 divide-x divide-gray-200/60">
        <span className="text-[8px] sm:text-[9px] font-medium text-[#3E2723] px-1 text-center w-1/3 truncate">
          ★ {product.rating}
        </span>
        <span className="text-[8px] sm:text-[9px] text-gray-400 px-1 text-center w-1/3 truncate">
          {product.originalPrice ? <s>{product.originalPrice.toLocaleString('fr-FR')}</s> : ''}
        </span>
        <span className="text-[9px] sm:text-[11px] font-extrabold text-[#3E2723] px-1 text-center w-1/3 truncate">
          {product.price.toLocaleString('fr-FR')}
        </span>
      </div>

      {/* CTA Button */}
      <div className="w-full bg-[#111111] text-white text-[9px] sm:text-[11px] font-semibold py-1.5 rounded-[8px] mt-auto text-center group-hover:bg-[#FF9800] transition-colors duration-300">
        Commander
      </div>
    </Link>
  );
}
