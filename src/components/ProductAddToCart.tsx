import { useState } from 'react';
import { Product } from '../lib/products';

export function ProductAddToCart({ product }: { product: Product }) {
  // Select the "Le plus choisi" offer by default, or the second one, or the first one.
  const defaultSelected = product.offers.find(o => o.badge === "Le plus choisi")?.id || product.offers[1]?.id || product.offers[0]?.id;
  const [selectedOfferId, setSelectedOfferId] = useState(defaultSelected);

  const selectedOffer = product.offers.find(o => o.id === selectedOfferId) || product.offers[0];

  return (
    <div className="mt-8 flex flex-col gap-4">
      <div className="space-y-3">
        {product.offers.map(offer => {
          const isSelected = selectedOfferId === offer.id;
          return (
            <button
              key={offer.id}
              aria-pressed={isSelected}
              onClick={() => setSelectedOfferId(offer.id)}
              className={`w-full text-left relative rounded-2xl border-2 p-4 flex items-center justify-between transition-all duration-200 ${
                isSelected ? 'border-primary bg-primary/5 shadow-md' : 'border-border bg-white hover:border-primary/30'
              }`}
            >
              <div className="flex items-center gap-4">
                {/* Cercle radio */}
                <div className={`shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-primary' : 'border-border'}`}>
                  {isSelected && <div className="w-2.5 h-2.5 bg-secondary rounded-full" />}
                </div>
                
                {/* Label + sous-label */}
                <div>
                  <p className="font-extrabold text-foreground text-sm sm:text-base">{offer.name}</p>
                  <p className="text-xs text-muted mt-0.5">{offer.desc}</p>
                </div>
              </div>
              
              {/* Prix + économies */}
              <div className="text-right">
                <p className="font-extrabold text-foreground sm:text-lg">{offer.price.toLocaleString('fr-FR')} <span className="text-xs">XOF</span></p>
                {offer.savings > 0 && <p className="text-xs text-success font-bold mt-0.5">Économisez {offer.savings.toLocaleString('fr-FR')} XOF</p>}
              </div>
              
              {/* Badge */}
              {offer.badge && (
                <span className="absolute -top-3 right-4 bg-secondary text-white text-[10px] sm:text-xs font-extrabold px-3 py-1 rounded-full shadow-sm z-10 whitespace-nowrap">
                  {offer.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <button className="w-full bg-primary text-white font-bold py-4 rounded-xl hover:bg-primary/90 active:scale-[0.98] transition-all text-base min-h-[56px] shadow-lg shadow-primary/20 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2">
          <span>Commander Maintenant</span>
          <span className="hidden sm:inline">·</span>
          <span>{selectedOffer.price.toLocaleString('fr-FR')} XOF</span>
        </button>
        <p className="text-xs text-center text-muted font-medium mt-3">
          Paiement à la livraison · Aucun paiement en ligne
        </p>
      </div>
    </div>
  );
}
