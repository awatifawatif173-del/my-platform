import { Product } from '../lib/products';
import { TriangleAlert, CircleX, Star, CircleCheckBig } from 'lucide-react';

export function ComparisonSection({ product }: { product: Product }) {
  return (
    <section className="bg-surface-rose py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center mb-12 sm:mb-16">
          <span className="inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-primary uppercase mb-3 bg-white px-3 py-1 rounded-full shadow-sm">
            Pourquoi Cauri SHOP ?
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-foreground mb-4">
            Comparez — <span className="text-primary italic">Décidez par vous-même</span>
          </h2>
        </div>

        {/* Grid concurrents (cards blanches avec X rouges) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto mb-10">
          {product.competitors.map((comp, i) => (
            <div key={i} className="bg-white rounded-[2rem] border border-border p-6 sm:p-8 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <TriangleAlert className="w-5 h-5 text-red-500" />
                </div>
                <h3 className="font-extrabold text-foreground leading-tight">{comp.name}</h3>
              </div>
              <p className="text-xs font-bold text-red-500 mb-5 bg-red-50 inline-block px-2.5 py-1 rounded-md">{comp.cost}</p>
              <ul className="space-y-3">
                {comp.cons.map((con, j) => (
                  <li key={j} className="flex items-start gap-2.5 text-sm text-muted font-medium">
                    <CircleX className="shrink-0 w-4 h-4 text-red-400 mt-0.5" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Banner Cauri SHOP (fond gradient dark) */}
        <div className="max-w-5xl mx-auto bg-gradient-to-l from-primary to-foreground rounded-[2rem] p-6 sm:p-8 lg:p-10 text-white shadow-2xl relative overflow-hidden">
          {/* Abstract pattern */}
          <div className="absolute inset-0 opacity-10">
             <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M20 0L40 20L20 40L0 20Z" fill="currentColor"/></svg>
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-10">
            <div className="shrink-0 inline-flex items-center gap-2 bg-secondary/20 ring-1 ring-secondary/50 text-secondary px-4 py-2 rounded-full text-sm font-extrabold shadow-sm">
              <Star className="w-4 h-4 fill-current" /> Cauri SHOP
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 w-full">
              {product.cauriWinningRow.map((win, i) => (
                <div key={i} className="flex items-start gap-3 text-xs sm:text-sm font-bold bg-white/10 backdrop-blur-md rounded-xl p-3 sm:p-4 border border-white/5">
                  <CircleCheckBig className="w-5 h-5 text-secondary shrink-0" />
                  <span>{win}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
