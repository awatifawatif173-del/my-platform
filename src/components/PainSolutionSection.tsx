import { Product } from '../lib/products';
import { CircleCheckBig, CircleX } from 'lucide-react';

export function PainSolutionSection({ product }: { product: Product }) {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          
          {/* Image avec stat card (col-span-5) */}
          <div className="w-full max-w-md mx-auto lg:mx-0 lg:col-span-5 flex flex-col rounded-[2rem] overflow-hidden shadow-2xl border-4 sm:border-8 border-white bg-white lg:order-1 order-2">
            <div className="relative aspect-[4/5] bg-surface-rose">
              <img src={product.painImage} alt="Problèmes" className="object-cover w-full h-full" />
            </div>
            
            <div className="bg-foreground text-white p-4 sm:p-5 border-t border-secondary/30">
              <div className="flex items-center gap-3">
                <div className="shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-secondary/20 ring-1 ring-secondary/40 flex items-center justify-center">
                  <span className="text-xl sm:text-2xl font-extrabold text-secondary">{product.africanStat.number}</span>
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold leading-tight mb-0.5">{product.africanStat.label}</p>
                  <p className="text-[10px] text-white/60">Source : {product.africanStat.source}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Paires Pain/Solution (col-span-7) */}
          <div className="lg:col-span-7 lg:order-2 order-1">
            <span className="inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-primary uppercase mb-3 bg-primary/5 px-3 py-1 rounded-full">
              Vous vous reconnaissez ?
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-foreground mb-4 leading-tight">
              Des problèmes que vous connaissez — <span className="text-primary italic">résolus de l'intérieur</span>
            </h2>
            <p className="text-muted font-medium mb-10">Pas de mensonges. Des solutions réelles pour votre quotidien.</p>
            
            <div className="space-y-4">
              {product.painSolutionPairs.map((pair, i) => (
                <div key={i} className="bg-surface-rose rounded-2xl border border-border overflow-hidden shadow-sm">
                  {/* PAIN */}
                  <div className="flex items-start gap-3 p-4 sm:p-5 bg-white border-b border-border">
                    <div className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-red-100 flex items-center justify-center mt-0.5">
                      <CircleX className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
                    </div>
                    <p className="text-foreground font-extrabold italic text-sm sm:text-base leading-relaxed">{pair.pain}</p>
                  </div>
                  
                  {/* SOLUTION */}
                  <div className="flex items-start gap-3 p-4 sm:p-5 bg-success/5">
                    <div className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-success/15 flex items-center justify-center mt-0.5">
                      <CircleCheckBig className="w-4 h-4 sm:w-5 sm:h-5 text-success" />
                    </div>
                    <p className="text-foreground font-medium text-sm sm:text-base leading-relaxed">{pair.solution}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
