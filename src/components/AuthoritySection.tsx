import { Product } from '../lib/products';
import { UserCheck, Award } from 'lucide-react';

export function AuthoritySection({ product }: { product: Product }) {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Badges de certifications (Grid 2x2 ou 4 colonnes) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-16 lg:mb-24">
          {product.certifications.map((cert, i) => (
            <div key={i} className={`bg-gradient-to-br ${cert.gradient} rounded-2xl p-5 sm:p-6 text-center border border-black/5`}>
              <p className={`text-xl sm:text-2xl font-extrabold ${cert.textColor} mb-1`}>{cert.label}</p>
              <p className="text-[11px] sm:text-xs font-bold text-foreground/80 uppercase tracking-widest">{cert.sub}</p>
            </div>
          ))}
        </div>

        {/* Citation Expert & Stats (Grid 5 cols : 3 = quote, 2 = stats) */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 sm:gap-8">
          
          {/* Quote card (col-span-3) */}
          <div className="lg:col-span-3 bg-gradient-to-br from-primary to-foreground text-white rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden flex flex-col justify-center">
            {/* Cercles décoratifs abstraits */}
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full border-2 border-secondary/20 pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full border-2 border-secondary/15 pointer-events-none" />
            
            <div className="relative flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6 sm:gap-8 z-10">
              <div className="shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-secondary/15 ring-2 ring-secondary/40 flex items-center justify-center mt-2">
                <UserCheck className="w-10 h-10 sm:w-12 sm:h-12 text-secondary" />
              </div>
              
              <div>
                <div className="inline-flex items-center gap-1.5 bg-secondary/15 ring-1 ring-secondary/40 text-secondary px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold mb-4 sm:mb-5">
                  <Award className="w-3.5 h-3.5" /> Témoignage médical expert
                </div>
                <p className="text-base sm:text-lg lg:text-xl leading-relaxed font-medium mb-5 sm:mb-6 text-white/95">
                  "{product.expertQuote.quote}"
                </p>
                <div>
                  <p className="font-extrabold text-base sm:text-lg">{product.expertQuote.title}</p>
                  <p className="text-xs sm:text-sm text-white/70 mt-0.5">{product.expertQuote.subtitle}</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Stats grid (col-span-2) */}
          <div className="lg:col-span-2 grid grid-cols-2 gap-4 sm:gap-6">
            {product.stats.map((stat, i) => (
              <div key={i} className="bg-surface-rose rounded-2xl p-4 sm:p-6 border border-border text-center flex flex-col justify-center items-center shadow-sm">
                <p className="text-3xl sm:text-4xl font-extrabold text-primary mb-2">{stat.number}</p>
                <p className="text-[11px] sm:text-xs text-muted font-bold uppercase tracking-wider">{stat.label}</p>
              </div>
            ))}
          </div>

        </div>

      </div>
    </section>
  );
}
