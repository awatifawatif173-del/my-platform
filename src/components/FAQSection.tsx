import { useState } from 'react';
import { Product } from '../lib/products';
import { ChevronDown } from 'lucide-react';

function FAQAccordion({ items }: { items: { q: string, a: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="border border-border rounded-2xl overflow-hidden bg-white shadow-sm">
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={i} className="border-b border-border last:border-b-0">
            <button
              aria-expanded={isOpen}
              className="w-full flex items-center justify-between px-5 sm:px-6 py-4 sm:py-5 text-left transition-colors hover:bg-surface-rose/50"
              onClick={() => setOpenIndex(isOpen ? null : i)}
            >
              <span className="font-extrabold text-foreground text-sm sm:text-base pr-4">{item.q}</span>
              <ChevronDown className={`w-5 h-5 text-primary shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}
            >
              <div className="px-5 sm:px-6 pb-5 pt-1 text-sm sm:text-base text-muted font-medium leading-relaxed">
                {item.a}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function FAQSection({ product }: { product: Product }) {
  return (
    <section className="bg-surface-rose py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center mb-12 sm:mb-16">
          <span className="inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-primary uppercase mb-3 bg-white px-3 py-1 rounded-full shadow-sm">
            Vos questions
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-foreground">
            Transparence <span className="text-primary italic">Totale</span>
          </h2>
        </div>

        <div className="max-w-3xl mx-auto space-y-10 sm:space-y-12">
          
          <div>
            <h3 className="text-xl font-extrabold text-foreground mb-4 pl-2 border-l-4 border-secondary">
              Sur le Produit & Cauri SHOP
            </h3>
            <FAQAccordion items={product.faqs} />
          </div>

          <div>
            <h3 className="text-xl font-extrabold text-foreground mb-4 pl-2 border-l-4 border-secondary">
              Paiement & Livraison
            </h3>
            <FAQAccordion items={product.shippingFaqs} />
          </div>

        </div>

      </div>
    </section>
  );
}
