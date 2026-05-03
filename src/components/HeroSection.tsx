import { Product } from '../lib/products';
import { ProductAddToCart } from './ProductAddToCart';
import { Flame, Star } from 'lucide-react';

export function HeroSection({ product }: { product: Product }) {
  return (
    <section className="bg-gradient-to-b from-background via-surface-rose to-primary-soft py-8 sm:py-12 lg:py-20 overflow-hidden relative">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
          
          {/* Colonne Gauche (Image) */}
          <div className="w-full max-w-md lg:max-w-xl mx-auto flex flex-col gap-4 relative">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-primary/10 blur-3xl scale-150 rounded-full z-0 pointer-events-none" />
            
            <div className="relative aspect-square rounded-[2rem] shadow-2xl border-4 sm:border-8 border-white/40 overflow-hidden bg-surface-rose z-10">
              <img src={product.heroImage} alt={product.nameFr} className="object-cover w-full h-full" />
            </div>

            {/* 4 Mini-Statistiques */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 relative z-10">
              {product.keyFacts.map((fact, i) => (
                <div key={i} className="bg-white/95 backdrop-blur rounded-xl border border-border/70 p-3 text-center shadow-sm flex flex-col justify-center">
                  <p className="font-extrabold text-primary text-sm sm:text-base leading-none mb-1">{fact.value}</p>
                  <p className="text-[10px] sm:text-xs text-muted font-medium leading-tight">{fact.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Colonne Droite (Info + Achat) */}
          <div className="w-full max-w-lg mx-auto lg:mx-0 flex flex-col">
            
            <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-full px-3 py-1.5 text-xs font-extrabold w-fit mb-6 shadow-sm">
              <Flame className="w-4 h-4 animate-pulse-flame" />
              {product.urgencyLine}
            </div>

            <h1 className="font-heading text-[28px] sm:text-4xl lg:text-5xl font-extrabold text-foreground leading-tight mb-4">
              {product.heroHeadline}
            </h1>
            
            <div className="border-l-4 border-secondary pl-4 py-1 mb-6">
              <p className="text-muted text-base sm:text-lg font-medium">
                {product.heroSubheadline}
              </p>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <div className="flex text-yellow-500">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <span className="font-bold text-foreground text-sm">4.8</span>
              <span className="text-muted text-xs font-medium">({product.reviewCount} avis · vérifiés)</span>
            </div>
            
            <div className="mt-2">
              <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">À partir de</p>
              <p className="text-3xl sm:text-4xl font-extrabold text-primary">
                {product.offers[0].price.toLocaleString('fr-FR')} <span className="text-xl">XOF</span>
              </p>
            </div>

            <ProductAddToCart product={product} />

          </div>
        </div>
      </div>
    </section>
  );
}
