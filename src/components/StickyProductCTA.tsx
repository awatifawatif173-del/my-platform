import { useState, useEffect } from 'react';
import { Product } from '../lib/products';

export function StickyProductCTA({ product }: { product: Product }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only show on mobile
    if (window.innerWidth >= 768) return;

    const handleScroll = () => {
      // Show CTA when scrolled down ~600px (past the hero CTA)
      if (window.scrollY > 600) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Check on mount
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const selectedOffer = product.offers.find(o => o.badge === "Le plus choisi") || product.offers[1] || product.offers[0];

  return (
    <div 
      className={`fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white border-t border-border shadow-[0_-4px_24px_-4px_rgba(0,0,0,0.1)] px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-3 transition-transform duration-300 ease-out ${
        isVisible ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <button 
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="w-full bg-primary text-white font-bold py-3.5 rounded-2xl active:scale-[0.98] transition-transform text-sm shadow-md flex items-center justify-center gap-1.5"
      >
        <span>Commander Maintenant</span>
        <span>·</span>
        <span>{selectedOffer.price.toLocaleString('fr-FR')} XOF</span>
      </button>
      <p className="text-[10px] text-center text-muted mt-1.5 font-bold uppercase tracking-wider">
        Paiement à la livraison · Zéro risque
      </p>
    </div>
  );
}
