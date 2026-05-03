import { Product } from '../lib/products';
import { Star, CircleCheckBig } from 'lucide-react';

export function TestimonialsSection({ product }: { product: Product }) {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center mb-12 sm:mb-16">
          <span className="inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-primary uppercase mb-3 bg-primary/5 px-3 py-1 rounded-full">
            Vrais clients
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-foreground mb-4">
            Ce que disent <span className="text-secondary underline decoration-secondary/30 underline-offset-4">{product.reviewCount}+</span> clients satisfaits
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto">
          {product.testimonials.map((testimonial, i) => (
            <div key={i} className="bg-surface-rose rounded-[2rem] p-6 sm:p-8 border border-border relative flex flex-col shadow-sm hover:shadow-md transition-shadow">
              {/* Guillemet décoratif */}
              <div className="absolute -top-2 left-6 text-7xl text-primary/10 font-heading select-none leading-none">"</div>
              
              {/* 5 étoiles */}
              <div className="flex text-yellow-500 mb-5 relative z-10">
                {[...Array(5)].map((_, j) => <Star key={j} className="w-5 h-5 fill-current" />)}
              </div>
              
              {/* Texte témoignage */}
              <p className="text-foreground text-sm sm:text-base leading-relaxed font-medium mb-8 flex-grow relative z-10 italic">
                {testimonial.text}
              </p>
              
              {/* Footer : Avatar initiale + Nom + Ville + Badge vérifié */}
              <div className="flex items-center gap-3 pt-5 border-t border-border/80 relative z-10">
                <div className="shrink-0 w-12 h-12 bg-primary rounded-full flex items-center justify-center text-secondary text-lg font-extrabold ring-2 ring-primary-soft">
                  {testimonial.name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-foreground text-sm sm:text-base truncate">{testimonial.name}</p>
                  <p className="text-[11px] sm:text-xs text-muted truncate">{testimonial.age} · {testimonial.city}</p>
                </div>
                <div className="shrink-0 inline-flex items-center gap-1.5 text-[10px] text-success font-extrabold bg-success/10 px-2.5 py-1.5 rounded-full">
                  <CircleCheckBig className="w-3.5 h-3.5" /> Vérifié
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
