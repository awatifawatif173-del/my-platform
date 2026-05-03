import { Product } from '../lib/products';
import { Heart } from 'lucide-react';

export function TimelineSection({ product }: { product: Product }) {
  return (
    <section className="bg-surface-rose py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center mb-12 sm:mb-16">
          <span className="inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-primary uppercase mb-3 bg-white px-3 py-1 rounded-full shadow-sm">
            Simple comme bonjour
          </span>
          <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-foreground mb-4">
            Votre commande en 3 étapes — <span className="text-primary italic">Zéro stress</span>
          </h2>
        </div>

        {/* Grid 3 colonnes desktop avec ligne de connexion */}
        <div className="grid md:grid-cols-3 gap-8 sm:gap-5 max-w-5xl mx-auto relative px-4 sm:px-0">
          {/* Ligne de connexion desktop */}
          <div className="hidden md:block absolute top-[4.5rem] left-[15%] right-[15%] h-1 bg-gradient-to-r from-primary/20 via-secondary/40 to-primary/20 z-0 rounded-full" />
          
          {product.timeline.map((step, i) => (
            <div key={i} className="relative z-10 flex flex-col items-center text-center bg-white rounded-[2rem] p-6 sm:p-8 border border-border shadow-md hover:border-primary/30 transition-all hover:-translate-y-1">
              {/* Numéro cercle */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-primary text-secondary rounded-full flex items-center justify-center shadow-lg ring-4 ring-white ring-offset-2 ring-offset-surface-rose mb-6 text-2xl sm:text-3xl font-extrabold">
                {i + 1}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-foreground mb-3">{step.label}</h3>
              <p className="text-muted text-sm leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        {/* Banner bas */}
        <div className="mt-12 sm:mt-16 max-w-3xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border-[3px] border-secondary/30 shadow-xl">
          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-5 sm:gap-6">
            <div className="shrink-0 bg-primary text-secondary rounded-2xl p-4 ring-4 ring-secondary/15">
              <Heart className="w-8 h-8" />
            </div>
            <div>
              <p className="text-lg sm:text-xl font-extrabold text-foreground leading-snug">
                La première commande <span className="text-primary">vous convainc</span>.<br className="hidden sm:block" />
                La garantie 30j <span className="text-secondary">vous rassure</span>.
              </p>
              <p className="text-sm text-muted mt-2 font-medium">Rejoignez la famille Cauri SHOP aujourd'hui.</p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
