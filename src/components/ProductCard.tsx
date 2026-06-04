import { type FC } from 'react';
import { Link } from 'react-router-dom';
import { prefetchProduct } from '../lib/storefront-products';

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

export const ProductCard: FC<{ product: Product }> = ({ product }) => {
  return (
    <Link
      to={`/products/${product.id}`}
      onPointerEnter={() => prefetchProduct(product.id)}
      onTouchStart={() => prefetchProduct(product.id)}
      className="group border border-gray-200 rounded-[14px] bg-white p-1.5 flex flex-col h-full relative cursor-pointer hover:scale-[1.03] hover:shadow-[0_10px_20px_rgba(0,0,0,0.08)] hover:border-[#FF9800] transition-all duration-300 ease-out"
    >
      {/* ── IMAGE AREA ── */}
      <img
        src={product.image}
        alt={product.name}
        loading="lazy"
        decoding="async"
        className="aspect-square w-full rounded-lg object-cover mb-1.5"
      />

      {/* ── DETAILS AREA ── */}
      <h3 className="text-[10px] sm:text-xs font-extrabold text-[#3E2723] line-clamp-1 leading-tight mb-0.5">
        {product.name}
      </h3>
      
      <p className="text-[8px] sm:text-[10px] text-gray-500 line-clamp-2 leading-tight mb-1.5 flex-grow">
        {product.subtitle}
      </p>

      {/* ── 2-Part Data Row (Rating & Pricing) ── */}
      <div className="flex justify-between items-center w-full mt-auto pt-2 border-t border-gray-100 mb-1">
        <span className="text-[10px] font-medium text-gray-500 px-1">
          ★ {product.rating}
        </span>
        <span className="text-[11px] sm:text-xs font-extrabold text-[#3E2723] px-1">
          {product.price.toLocaleString('fr-FR')} FCFA
        </span>
      </div>

      {/* CTA Button */}
      <div className="w-full bg-[#FF9800] text-white text-[9px] sm:text-[11px] font-semibold py-1.5 rounded-[8px] text-center group-hover:bg-[#3E2723] transition-colors duration-300">
        Commander
      </div>
    </Link>
  );
}
