import { Product, products } from '../lib/products';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function CrossSellSection({ product }: { product: Product }) {
  // Find cross sell products by id
  const crossSells = product.crossSells.map(csId => products.find(p => p.id === csId)).filter(Boolean) as Product[];

  if (crossSells.length === 0) return null;

  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="mb-10 sm:mb-12">
          <span className="inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-primary uppercase mb-3 bg-primary/5 px-3 py-1 rounded-full">
            Découvrez aussi
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground">
            Nos autres <span className="text-primary italic">produits premium</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 max-w-5xl">
          {crossSells.map((cs, i) => (
            <Link key={i} to={`/products/${cs.slug}`} className="bg-white rounded-[2rem] shadow-xl border border-border hover:border-primary/50 hover:-translate-y-1 transition-all group flex flex-col overflow-hidden relative">
              {/* Badge "Découvrir" */}
              <div className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 bg-secondary text-secondary-foreground text-[10px] sm:text-xs font-extrabold px-3 py-1.5 rounded-full shadow-sm">
                <Sparkles className="w-3.5 h-3.5" /> Découvrir
              </div>
              
              {/* Image carré */}
              <div className="aspect-square bg-surface-rose relative overflow-hidden">
                <img src={cs.heroImage} alt={cs.nameFr} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              </div>
              
              {/* Content */}
              <div className="p-5 sm:p-6 flex flex-col flex-grow">
                <h3 className="text-lg sm:text-xl font-extrabold mb-2 text-foreground group-hover:text-primary transition-colors">{cs.nameFr}</h3>
                <p className="text-sm text-muted font-medium mb-5 flex-grow line-clamp-3 leading-relaxed">{cs.shortBenefit}</p>
                <div className="flex items-end justify-between pt-5 border-t border-border">
                  <div>
                    <p className="text-[10px] text-muted font-bold uppercase tracking-wider mb-0.5">À partir de</p>
                    <p className="text-xl font-extrabold text-foreground leading-none">{cs.offers[0].price.toLocaleString('fr-FR')} XOF</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary font-extrabold text-sm px-4 py-2.5 rounded-xl group-hover:bg-primary group-hover:text-white transition-colors">
                    Voir <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  );
}
