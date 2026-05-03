import { Link } from 'react-router-dom';
import { ShieldCheck, HeartHandshake, Truck, ArrowRight, Star, Crown, Shield } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { FaqSection } from '../components/FaqSection';
import { productsList, reviewsList } from '../data';

export function HomePage() {
  return (
    <>
      {/* ── HERO (BRAND MYTH) ── */}
      <section className="relative w-full h-[280px] sm:h-[300px] md:h-[350px] bg-[#3E2723] overflow-hidden flex items-center">
        {/* Right side abstract glowing floating Cauri elements */}
        <div className="absolute right-0 top-0 bottom-0 w-[80%] sm:w-[60%] pointer-events-none flex items-center justify-end">
          {/* Abstract glowing aura */}
          <div className="absolute right-[-20%] md:right-[5%] top-1/2 -translate-y-1/2 w-[300px] sm:w-[400px] h-[300px] sm:h-[400px] bg-[#FF9800]/20 blur-[60px] md:blur-[80px] rounded-full" />
          {/* Floating SVG curves representing the golden Cauri */}
          <svg viewBox="0 0 200 200" className="w-[200px] h-[200px] sm:w-[300px] sm:h-[300px] md:w-[400px] md:h-[400px] absolute right-[-10%] md:right-[10%] top-1/2 -translate-y-1/2 drop-shadow-[0_0_20px_rgba(255,152,0,0.4)]" xmlns="http://www.w3.org/2000/svg">
            <path d="M100 20 C 150 20, 180 60, 180 100 C 180 140, 150 180, 100 180 C 50 180, 20 140, 20 100 C 20 60, 50 20, 100 20 Z" fill="none" stroke="url(#goldGradient)" strokeWidth="2" opacity="0.3" />
            <path d="M100 40 C 130 40, 160 70, 160 100 C 160 130, 130 160, 100 160 C 70 160, 40 130, 40 100 C 40 70, 70 40, 100 40 Z" fill="none" stroke="url(#goldGradient)" strokeWidth="4" opacity="0.6" />
            <path d="M100 60 C 110 60, 140 80, 140 100 C 140 120, 110 140, 100 140 C 90 140, 60 120, 60 100 C 60 80, 90 60, 100 60 Z" fill="none" stroke="url(#goldGradient)" strokeWidth="6" />
            <path stroke="url(#goldGradient)" strokeWidth="8" strokeLinecap="round" d="M100 80 L 100 120" />
            <defs>
              <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFC107" />
                <stop offset="50%" stopColor="#FF9800" />
                <stop offset="100%" stopColor="#E65100" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10 flex items-center h-full">
          {/* Left Column: Typography */}
          <div className="w-[90%] sm:w-[60%] flex flex-col justify-center h-full relative z-20">
            {/* Eyebrow */}
            <span className="text-[#F9F6F0]/80 text-[9px] sm:text-[11px] md:text-xs font-medium tracking-[0.3em] uppercase mb-3 block">
              🐚 L'Héritage de la Confiance
            </span>

            {/* Main Headline */}
            <h1 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-[#F9F6F0] leading-[1.15] mb-4 font-sans tracking-tight">
              L'Écrin de l'Excellence.<br />
              <span className="text-[#FF9800]">La Signature de la Sérénité.</span>
            </h1>

            {/* Sub-headline */}
            <p className="text-[#F9F6F0]/70 text-[10px] sm:text-xs md:text-sm lg:text-base leading-relaxed mb-6 max-w-[280px] sm:max-w-sm md:max-w-md font-sans">
              Au-delà d'un simple achat, une expérience de prestige. Plongez dans l'innovation authentique et ne réglez qu'au moment où la magie opère entre vos mains.
            </p>

            {/* CTA Button */}
            <div>
              <Link
                to="/collections"
                className="inline-flex items-center justify-center bg-transparent border border-[#F9F6F0]/30 hover:border-[#FF9800] hover:bg-[#FF9800]/10 text-[#F9F6F0] font-medium px-5 sm:px-8 py-2.5 sm:py-3 rounded-full text-[10px] sm:text-xs md:text-sm transition-all duration-300 backdrop-blur-sm"
              >
                Entrer dans l'Univers
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST BADGES (Marquee) ── */}
      <section className="bg-cauri-cream border-b border-border overflow-hidden flex relative z-20 py-2 sm:py-2.5">
        <div className="flex shrink-0 animate-marquee items-center" style={{ animationDuration: '30s' }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center shrink-0">
              <div className="flex items-center gap-2 px-6 sm:px-8">
                <ShieldCheck className="w-4 h-4 text-[#3E2723]" />
                <span className="text-[10px] sm:text-xs font-bold text-[#3E2723] uppercase tracking-wider whitespace-nowrap">
                  100% Authentique
                </span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[#3E2723]/30 shrink-0" />
              <div className="flex items-center gap-2 px-6 sm:px-8">
                <HeartHandshake className="w-4 h-4 text-[#3E2723]" />
                <span className="text-[10px] sm:text-xs font-bold text-[#3E2723] uppercase tracking-wider whitespace-nowrap">
                  Garantie 30 jours
                </span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[#3E2723]/30 shrink-0" />
              <div className="flex items-center gap-2 px-6 sm:px-8">
                <Truck className="w-4 h-4 text-[#3E2723]" />
                <span className="text-[10px] sm:text-xs font-bold text-[#3E2723] uppercase tracking-wider whitespace-nowrap">
                  Paiement à la livraison
                </span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[#3E2723]/30 shrink-0" />
            </div>
          ))}
        </div>
        <div className="flex shrink-0 animate-marquee items-center" aria-hidden="true" style={{ animationDuration: '30s' }}>
          {[...Array(6)].map((_, i) => (
            <div key={`dup-${i}`} className="flex items-center shrink-0">
              <div className="flex items-center gap-2 px-6 sm:px-8">
                <ShieldCheck className="w-4 h-4 text-[#3E2723]" />
                <span className="text-[10px] sm:text-xs font-bold text-[#3E2723] uppercase tracking-wider whitespace-nowrap">
                  100% Authentique
                </span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[#3E2723]/30 shrink-0" />
              <div className="flex items-center gap-2 px-6 sm:px-8">
                <HeartHandshake className="w-4 h-4 text-[#3E2723]" />
                <span className="text-[10px] sm:text-xs font-bold text-[#3E2723] uppercase tracking-wider whitespace-nowrap">
                  Garantie 30 jours
                </span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[#3E2723]/30 shrink-0" />
              <div className="flex items-center gap-2 px-6 sm:px-8">
                <Truck className="w-4 h-4 text-[#3E2723]" />
                <span className="text-[10px] sm:text-xs font-bold text-[#3E2723] uppercase tracking-wider whitespace-nowrap">
                  Paiement à la livraison
                </span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[#3E2723]/30 shrink-0" />
            </div>
          ))}
        </div>
      </section>

      {/* ── PRODUITS ── */}
      <section id="produits" className="py-8 sm:py-10">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">

          {/* En-tête section */}
          <div className="text-center mb-6 sm:mb-8">
            <span className="text-secondary text-sm font-bold uppercase tracking-widest">
              Notre Boutique
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground mt-2">
              Produits Sélectionnés
              <br className="hidden sm:block" />
              <span className="text-primary"> avec Soin</span>
            </h2>
            <p className="text-muted mt-3 text-sm sm:text-base max-w-xl mx-auto">
              Chaque produit est testé, vérifié et garanti authentique. 
              Découvrez notre sélection premium.
            </p>
          </div>

          {/* Grille 2 colonnes mobile / 3 colonnes desktop */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {productsList.slice(0, 6).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Bouton voir plus */}
          <div className="text-center mt-6">
            <Link
              to="/collections"
              className="inline-flex items-center gap-2 bg-primary text-white font-bold px-8 py-4 rounded-xl hover:bg-primary/90 transition-all hover:scale-105"
            >
              Voir tous les produits
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>

        </div>
      </section>

      {/* ── SEPARATOR: BOLDEST CAURI-TEXTURED SNAKE ── */}
      <div className="w-full h-12 sm:h-16 overflow-hidden flex items-center relative bg-transparent">
        <div className="flex animate-liquid-snake shrink-0" style={{ filter: 'drop-shadow(0 0 10px #FF9800)' }}>
          {[...Array(4)].map((_, i) => {
            const patternId = `cauri-snake-pattern-${i}`;
            return (
              <svg key={i} width="1000" height="64" viewBox="0 0 1000 64" xmlns="http://www.w3.org/2000/svg" className="shrink-0 fill-none" style={{ strokeWidth: 8 }}>
                <defs>
                  <pattern id={patternId} x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
                    {/* Deep Mahogany Brown Base */}
                    <rect width="60" height="60" fill="#3E2723" />
                    {/* Luminous Citrus Orange Abstract Cauri Silhouette */}
                    <path d="M 30 10 C 45 15, 45 45, 30 50 C 15 45, 15 15, 30 10 Z" fill="#FF9800" />
                    {/* Inner Cauri Slit and Teeth (Mahogany over Orange) */}
                    <path d="M 30 18 L 30 42" stroke="#3E2723" strokeWidth="3" strokeLinecap="round" />
                    <path d="M 23 23 L 37 23 M 22 30 L 38 30 M 23 37 L 37 37" stroke="#3E2723" strokeWidth="2.5" strokeLinecap="round" />
                    {/* Geometric Tribal Motifs (Orange on Mahogany) */}
                    <polygon points="10,30 13,34 10,38 7,34" fill="#FF9800" />
                    <polygon points="50,30 53,34 50,38 47,34" fill="#FF9800" />
                    <circle cx="30" cy="5" r="2.5" fill="#FF9800" />
                    <circle cx="30" cy="55" r="2.5" fill="#FF9800" />
                  </pattern>
                </defs>
                {/* Wavy Path using the snake texture */}
                <path 
                  stroke={`url(#${patternId})`} 
                  strokeLinecap="round" 
                  d="M0,32 Q125,56 250,32 T500,32 Q625,56 750,32 T1000,32" 
                />
              </svg>
            );
          })}
        </div>
      </div>

      {/* ── TÉMOIGNAGES (Infographie Radiale) ── */}
      <section className="bg-cauri-cream pt-8 pb-4 sm:pt-10 sm:pb-6 overflow-hidden">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center mb-4 sm:mb-6">
            <span className="text-[#F97316] text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em]">
              L'Excellence Approuvée
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#3E2723] mt-2 tracking-tight">
              Avis de nos clients
            </h2>
          </div>

          {/* Wrapper for the radial infographic */}
          <div 
            className="relative w-full max-w-4xl mx-auto aspect-[1.8/1] sm:aspect-[2/1]"
            style={{ containerType: 'inline-size' }}
          >
            {/* The Central Badge */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30cqw] h-[30cqw] rounded-full bg-[#3E2723] shadow-2xl flex flex-col items-center justify-center border-[1.5cqw] border-[#F9F6F0] z-30">
              <div className="absolute inset-0 rounded-full border-[0.2cqw] border-[#F97316]/40 m-[1.5cqw]" />
              <div className="absolute inset-0 bg-[#F97316]/20 blur-[2cqw] rounded-full scale-110 pointer-events-none animate-pulse" />
              
              <span className="text-[7cqw] drop-shadow-md relative z-10 text-[#F97316] leading-none mb-[0.5cqw]">🐚</span>
              <span className="font-extrabold text-white text-[3.5cqw] tracking-[0.1em] leading-none z-10 text-center uppercase">
                CAURI<br/>SHOP
              </span>
              <span className="text-[#F97316] text-[1.5cqw] font-bold uppercase tracking-[0.2em] mt-[1.5cqw] z-10 opacity-90">
                100% Vérifié
              </span>
            </div>

            {/* Dashed Circular Arc representing connectivity */}
            <div className="absolute w-[52cqw] h-[52cqw] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[0.3cqw] border-dashed border-[#3E2723]/20 z-10" />

            {/* Review Nodes */}
            {[
              { id: 0, xOffset: -21.3, yOffset: -14.9, align: 'right', review: reviewsList[0] },
              { id: 1, xOffset: -21.3, yOffset: 14.9, align: 'right', review: reviewsList[1] },
              { id: 2, xOffset: 21.3, yOffset: -14.9, align: 'left',  review: reviewsList[2] },
              { id: 3, xOffset: 21.3, yOffset: 14.9, align: 'left',  review: reviewsList[3] },
            ].map((node) => (
              <div 
                key={node.id} 
                className="absolute z-20"
                style={{ left: `calc(50% + ${node.xOffset}cqw)`, top: `calc(50% + ${node.yOffset}cqw)` }}
              >
                {/* Node Dot / Marker */}
                <div className="absolute w-[4cqw] h-[4cqw] -mt-[2cqw] -ml-[2cqw] rounded-full bg-[#F97316] border-[0.6cqw] border-[#F9F6F0] shadow-md flex items-center justify-center z-30 ring-1 ring-[#F97316]/20">
                   <span className="text-white font-bold leading-none text-[1.6cqw] uppercase">{node.review.name.charAt(0)}</span>
                </div>
                
                {/* Review Context Container */}
                {node.align === 'right' ? (
                  <div className="absolute right-[3.5cqw] top-1/2 -translate-y-1/2 w-[26cqw] bg-white rounded-[1.5cqw] shadow-[0_8px_30px_-4px_rgba(249,115,22,0.15)] border border-[#F97316]/30 p-[2cqw] flex flex-col items-end text-right z-20 group transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_12px_40px_-4px_rgba(249,115,22,0.25)] hover:border-[#F97316]/50">
                    <div className="absolute top-1/2 -right-[0.61cqw] -translate-y-1/2 w-[1.2cqw] h-[1.2cqw] bg-white border-t border-r border-[#F97316]/30 group-hover:border-[#F97316]/50 rotate-45 transition-colors duration-300" />
                    <div className="flex gap-[0.2cqw] mb-[0.8cqw] relative z-10">
                      {[...Array(5)].map((_, i) => <Star key={i} className="w-[1.8cqw] h-[1.8cqw] text-[#F97316] fill-[#F97316]" />)}
                    </div>
                    <p className="text-[#3E2723] font-bold text-[1.8cqw] leading-snug line-clamp-3 relative z-10">
                      "{node.review.text}"
                    </p>
                    <span className="text-[#F97316]/80 font-bold text-[1.4cqw] mt-[0.8cqw] uppercase tracking-wider relative z-10">
                      — {node.review.name}
                    </span>
                  </div>
                ) : (
                  <div className="absolute left-[3.5cqw] top-1/2 -translate-y-1/2 w-[26cqw] bg-white rounded-[1.5cqw] shadow-[0_8px_30px_-4px_rgba(249,115,22,0.15)] border border-[#F97316]/30 p-[2cqw] flex flex-col items-start text-left z-20 group transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_12px_40px_-4px_rgba(249,115,22,0.25)] hover:border-[#F97316]/50">
                    <div className="absolute top-1/2 -left-[0.61cqw] -translate-y-1/2 w-[1.2cqw] h-[1.2cqw] bg-white border-b border-l border-[#F97316]/30 group-hover:border-[#F97316]/50 rotate-45 transition-colors duration-300" />
                    <div className="flex gap-[0.2cqw] mb-[0.8cqw] relative z-10">
                      {[...Array(5)].map((_, i) => <Star key={i} className="w-[1.8cqw] h-[1.8cqw] text-[#F97316] fill-[#F97316]" />)}
                    </div>
                    <p className="text-[#3E2723] font-bold text-[1.8cqw] leading-snug line-clamp-3 relative z-10">
                      "{node.review.text}"
                    </p>
                    <span className="text-[#F97316]/80 font-bold text-[1.4cqw] mt-[0.8cqw] uppercase tracking-wider relative z-10">
                      — {node.review.name}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
          
        </div>
      </section>

      {/* ── NOTRE HISTOIRE (LUXURY SECTION) ── */}
      <section className="py-8 sm:py-10 bg-cauri-cream relative overflow-hidden">
        {/* Subtle Watermark (Optional) */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#F97316]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-center">

            {/* Left Column: Visual */}
            <div className="relative w-full h-[300px] md:h-[500px]">
              <div className="w-full h-full rounded-tr-[80px] rounded-bl-[80px] overflow-hidden shadow-2xl relative border-[4px] border-[#F9F6F0]">
                <img
                  src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80"
                  alt="Histoire de Cauri"
                  className="object-cover w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#3E2723]/60 via-transparent to-transparent flex items-end p-6 md:p-8">
                  {/* Optional: Add content in bottom left if needed */}
                </div>
              </div>

              {/* Overlapping Badge */}
              <div className="absolute -bottom-6 -right-2 md:-bottom-10 md:-right-6 w-24 h-24 md:w-32 md:h-32 bg-[#3E2723] rounded-full flex flex-col items-center justify-center p-2 shadow-2xl border-4 border-[#F9F6F0] z-20">
                <span className="text-[10px] md:text-xs text-secondary-soft mb-1 font-medium">100%</span>
                <span className="text-[#F97316] font-extrabold text-[11px] md:text-[14px] uppercase tracking-wider text-center leading-tight">
                  Confiance
                </span>
              </div>
            </div>

            {/* Right Column: Typography */}
            <div className="flex flex-col pt-8 md:pt-0">
              <span className="text-[#F97316] text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] mb-2 md:mb-3">
                Notre Histoire
              </span>
              <h2 className="text-2xl md:text-4xl font-extrabold text-[#3E2723] leading-tight mb-4 md:mb-6 font-sans">
                Quand la Confiance<br className="hidden md:block" /> Devient une Marque
              </h2>
              <p className="text-[#3E2723]/80 text-sm md:text-base leading-relaxed mb-6 md:mb-8 max-w-lg">
                Au cœur de l'Afrique, le Cauri était la première monnaie d'échange, symbolisant la confiance absolue et la richesse.
              </p>

              {/* Bullets */}
              <div className="space-y-4 md:space-y-6">
                {/* Bullet 1 */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-full bg-[#F97316]/20 flex items-center justify-center">
                    <Shield className="w-5 h-5 md:w-6 md:h-6 text-[#3E2723]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#3E2723] text-sm md:text-base mb-1">Votre valeur préservée</h3>
                    <p className="text-[#3E2723]/70 text-xs md:text-sm leading-relaxed">
                      Aujourd'hui, nous avons fait du Cauri notre emblème pour vous garantir une sécurité totale.
                    </p>
                  </div>
                </div>

                {/* Bullet 2 */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-full bg-[#F97316]/20 flex items-center justify-center">
                    <Crown className="w-5 h-5 md:w-6 md:h-6 text-[#3E2723]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#3E2723] text-sm md:text-base mb-1">L'Excellence Africaine</h3>
                    <p className="text-[#3E2723]/70 text-xs md:text-sm leading-relaxed">
                      Plus qu'une boutique, un mouvement pour vous offrir la qualité Premium que vous méritez.
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <FaqSection />

      {/* ── FINAL CTA ── */}
      <section className="bg-primary py-8 sm:py-10 relative overflow-hidden">
        {/* Background details */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3 pointer-events-none" />

        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mb-4">
            Prêt à vivre<br />
            <span className="text-secondary">L'Excellence Africaine ?</span>
          </h2>
          <p className="text-white/80 text-base sm:text-lg mb-8 max-w-lg mx-auto">
            Rejoignez des milliers de clients satisfaits. Paiement à la livraison, 
            garantie 30 jours. Zéro risque.
          </p>
          <Link
            to="/collections"
            className="inline-flex items-center gap-2 bg-secondary hover:bg-secondary/90 text-white font-bold px-10 py-4 rounded-xl text-base transition-all hover:scale-105 shadow-xl"
          >
            🐚 Commander maintenant
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
