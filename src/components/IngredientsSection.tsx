import { Product } from '../lib/products';
import { ShieldCheck, Check as CheckIcon, FlaskConical, Sparkles } from 'lucide-react';

export function IngredientsSection({ product }: { product: Product }) {
  const nots = [
    "Faux produits",
    "Paiement à l'avance",
    "SAV inexistant",
    "Vendeurs anonymes",
    "Frais cachés",
    "Livraison aléatoire"
  ];

  return (
    <section className="bg-surface-rose py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          
          {/* Cards Ingrédients (col-span-7) */}
          <div className="lg:col-span-7 lg:order-1 order-2">
            <span className="inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-primary uppercase mb-3 bg-white px-3 py-1 rounded-full shadow-sm">
              Les Points Forts
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-foreground mb-4 leading-tight">
              La qualité est dans les détails, pas dans les promesses
            </h2>
            <p className="text-muted font-medium mb-10">Chaque caractéristique est sélectionnée avec un soin absolu pour vous garantir l'Excellence.</p>
            
            <div className="space-y-4 sm:space-y-6">
              {product.ingredients.map((ingredient, i) => (
                <div key={i} className="bg-white rounded-2xl border border-border p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
                    <div className="shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-primary text-secondary flex items-center justify-center ring-2 ring-secondary/40">
                      <FlaskConical className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-foreground mb-1">{ingredient.name}</h3>
                      <span className="inline-block bg-primary/10 text-primary text-[10px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full">
                        {ingredient.dose}
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-foreground font-medium text-sm sm:text-base leading-relaxed mb-4">{ingredient.role}</p>
                  
                  <div className="flex items-start gap-2.5 bg-success/5 border border-success/20 rounded-xl p-3 sm:p-4">
                    <Sparkles className="w-4 h-4 text-success shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">{ingredient.feel}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Image + "Ce que vous ne trouverez PAS" (col-span-5) */}
          <div className="w-full max-w-md mx-auto lg:mx-0 lg:col-span-5 flex flex-col lg:order-2 order-1">
            <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden shadow-2xl border-4 sm:border-8 border-white bg-surface-rose">
              <img src={product.ingredientsImage} alt="Caractéristiques du produit" className="object-cover w-full h-full" />
            </div>
            
            <div className="mt-5 sm:mt-6 bg-white rounded-2xl border border-border p-5 sm:p-6 shadow-sm">
              <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2 mb-4">
                <ShieldCheck className="w-5 h-5 text-success" /> Ce que vous ne trouverez <span className="text-red-500 uppercase">pas</span> chez nous
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                {nots.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 text-[10px] sm:text-xs font-bold text-muted bg-surface-rose rounded-xl px-2.5 py-2 border border-border/50">
                    <div className="shrink-0 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-success/15 flex items-center justify-center">
                      <CheckIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-success" />
                    </div>
                    <span className="leading-tight">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
