import { Star, Truck, ShieldCheck, CheckCircle } from 'lucide-react';
import { Product } from '../components/ProductCard';

export function GenericProductView({ product }: { product: Product }) {
  return (
    <section className="bg-white py-10 sm:py-16">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
          
          {/* Image */}
          <div className="relative rounded-3xl overflow-hidden aspect-square bg-surface-rose border border-border order-1">
            <img 
              src={product.image} 
              alt={product.name} 
              className="w-full h-full object-cover"
            />
            {product.badge && (
              <span className="absolute top-4 left-4 bg-secondary text-white text-xs font-bold px-3 py-1 rounded-full shadow-md z-10">
                {product.badge}
              </span>
            )}
            {product.originalPrice && (
              <span className="absolute top-4 right-4 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full shadow-md z-10">
                -{Math.round((1 - product.price / product.originalPrice) * 100)}%
              </span>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col justify-center order-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground mb-4">
              {product.name}
            </h1>
            
            <div className="flex items-center gap-4 mb-6">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-5 h-5 ${i < Math.floor(product.rating) ? 'text-gold fill-gold' : 'text-border'}`} />
                ))}
              </div>
              <span className="text-sm font-bold text-muted underline decoration-border underline-offset-4">
                ({product.reviewCount} avis clients)
              </span>
            </div>
            
            <p className="text-lg text-muted font-medium mb-8 leading-relaxed">
              {product.subtitle}
            </p>

            <div className="bg-surface-rose rounded-2xl p-6 sm:p-8 mb-8 border border-border">
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-4xl font-extrabold text-primary">
                  {product.price.toLocaleString('fr-FR')} XOF
                </span>
                {product.originalPrice && (
                  <span className="text-xl text-muted line-through font-bold">
                    {product.originalPrice.toLocaleString('fr-FR')} XOF
                  </span>
                )}
              </div>
              <p className="text-sm text-foreground/80 font-bold flex items-center gap-2 mb-6">
                <CheckCircle className="w-4 h-4 text-success" /> En stock · Prêt à être expédié
              </p>

              <button className="w-full bg-secondary hover:bg-secondary/90 text-white font-extrabold py-4 rounded-xl text-lg transition-all hover:scale-[1.02] shadow-lg mb-4">
                Commander Maintenant
              </button>
              
              <p className="text-center text-[11px] font-bold text-muted uppercase tracking-wider">
                Paiement uniquement à la livraison. Zéro risque.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Truck className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="font-extrabold text-foreground text-sm uppercase mb-1">Livraison Rapide</h4>
                  <p className="text-muted text-sm font-medium">Expédition sous 24h. Paiement à la réception.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="font-extrabold text-foreground text-sm uppercase mb-1">Garantie 30 Jours</h4>
                  <p className="text-muted text-sm font-medium">Satisfait ou remboursé. Retours faciles.</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
