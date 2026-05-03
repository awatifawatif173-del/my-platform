import { Link } from 'react-router-dom';
import { ShieldCheck, HeartHandshake, Truck, ArrowRight, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { FaqSection } from '../components/FaqSection';
import { productsList, reviewsList } from '../data';

export function HomePage() {
  return (
    <>
      {/* ── HERO ── */}
      <section className="relative overflow-hidden">
        {/* Image de fond */}
        <div className="relative h-[85vh] min-h-[500px] max-h-[750px] bg-foreground">
          <img
            src="https://images.unsplash.com/photo-1618220179428-22790b46a0eb?auto=format&fit=crop&w=1920&q=80"
            alt="Cauri SHOP — L'Excellence Africaine"
            className="object-cover object-center w-full h-full"
          />
          {/* Overlay gradient */}
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/70 via-foreground/40 to-transparent" />
        </div>

        {/* Contenu texte par-dessus l'image */}
        <div className="absolute inset-0 flex items-center">
          <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="max-w-xl">
              {/* Badge */}
              <span className="inline-block bg-secondary/90 text-white text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider backdrop-blur-sm shadow-sm">
                🐚 Cauri SHOP · L'Excellence Africaine
              </span>

              {/* Titre principal */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight mb-4">
                La Boutique Premium<br />
                <span className="text-secondary">Zéro Risque.</span><br />
                Qualité Garantie.
              </h1>

              {/* Sous-titre */}
              <p className="text-white/90 text-base sm:text-lg mb-8 leading-relaxed">
                Des produits innovants sélectionnés avec soin.<br />
                Paiement à la livraison · Satisfait ou remboursé 30 jours.
              </p>

              {/* Boutons CTA */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  to="/collections"
                  className="bg-secondary hover:bg-secondary/90 text-white font-bold px-8 py-4 rounded-xl text-base transition-all hover:scale-105 text-center shadow-lg"
                >
                  Découvrir la boutique →
                </Link>
                <a
                  href="#produits"
                  className="bg-white/15 hover:bg-white/25 text-white font-semibold px-8 py-4 rounded-xl text-base transition-all border border-white/30 backdrop-blur-sm text-center"
                >
                  Voir les produits
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST BADGES ── */}
      <section className="bg-cauri-cream border-b border-border">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">

            {/* Badge 1 */}
            <div className="flex items-center gap-3 justify-center sm:justify-start">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-foreground text-sm">100% Authentique</p>
                <p className="text-muted text-xs">Produits certifiés & vérifiés</p>
              </div>
            </div>

            {/* Badge 2 */}
            <div className="flex items-center gap-3 justify-center">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <HeartHandshake className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-foreground text-sm">Garantie 30 jours</p>
                <p className="text-muted text-xs">Satisfait ou remboursé</p>
              </div>
            </div>

            {/* Badge 3 */}
            <div className="flex items-center gap-3 justify-center sm:justify-end">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-foreground text-sm">Paiement à la livraison</p>
                <p className="text-muted text-xs">Zéro risque · Zéro avance</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── PRODUITS ── */}
      <section id="produits" className="py-16 sm:py-20">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">

          {/* En-tête section */}
          <div className="text-center mb-10 sm:mb-14">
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
          <div className="text-center mt-10">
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

      {/* ── TÉMOIGNAGES (Infographie Radiale) ── */}
      <section className="bg-cauri-cream py-12 sm:py-20 overflow-hidden">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center mb-8 sm:mb-12">
            <span className="text-[#F97316] text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em]">
              L'Excellence Approuvée
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#3E2723] mt-2 tracking-tight">
              Avis de nos clients
            </h2>
          </div>

          {/* Wrapper for the radial infographic */}
          <div 
            className="relative w-full max-w-4xl mx-auto aspect-square bg-[#F9F6F0] rounded-[2cqw] shadow-sm border border-[#3E2723]/5"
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
            <div className="absolute top-[24%] left-[24%] right-[24%] bottom-[24%] rounded-full border-[0.3cqw] border-dashed border-[#3E2723]/20 z-10" />

            {/* Review Nodes */}
            {[
              { id: 0, x: 28.7, y: 35.1, align: 'right', review: reviewsList[0] },
              { id: 1, x: 28.7, y: 64.9, align: 'right', review: reviewsList[1] },
              { id: 2, x: 71.3, y: 35.1, align: 'left',  review: reviewsList[2] },
              { id: 3, x: 71.3, y: 64.9, align: 'left',  review: reviewsList[3] },
            ].map((node) => (
              <div 
                key={node.id} 
                className="absolute z-20"
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
              >
                {/* Node Dot / Marker */}
                <div className="absolute w-[4cqw] h-[4cqw] -mt-[2cqw] -ml-[2cqw] rounded-full bg-[#F97316] border-[0.6cqw] border-[#F9F6F0] shadow-sm flex items-center justify-center">
                   <span className="text-white font-bold leading-none text-[1.8cqw] uppercase">{node.review.name.charAt(0)}</span>
                </div>
                
                {/* Review Context Container */}
                {node.align === 'right' ? (
                  <div className="absolute right-[3cqw] top-1/2 -translate-y-1/2 w-[24cqw] flex flex-col items-end text-right">
                    <div className="flex gap-[0.2cqw] mb-[0.8cqw]">
                      {[...Array(5)].map((_, i) => <Star key={i} className="w-[2.2cqw] h-[2.2cqw] text-[#F97316] fill-[#F97316]" />)}
                    </div>
                    <p className="text-[#3E2723] font-extrabold text-[2.4cqw] leading-tight line-clamp-3">
                      "{node.review.text}"
                    </p>
                    <span className="text-[#3E2723]/60 font-semibold text-[1.8cqw] mt-[0.8cqw] uppercase tracking-wider">
                      — {node.review.name}
                    </span>
                  </div>
                ) : (
                  <div className="absolute left-[3cqw] top-1/2 -translate-y-1/2 w-[24cqw] flex flex-col items-start text-left">
                    <div className="flex gap-[0.2cqw] mb-[0.8cqw]">
                      {[...Array(5)].map((_, i) => <Star key={i} className="w-[2.2cqw] h-[2.2cqw] text-[#F97316] fill-[#F97316]" />)}
                    </div>
                    <p className="text-[#3E2723] font-extrabold text-[2.4cqw] leading-tight line-clamp-3">
                      "{node.review.text}"
                    </p>
                    <span className="text-[#3E2723]/60 font-semibold text-[1.8cqw] mt-[0.8cqw] uppercase tracking-wider">
                      — {node.review.name}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
          
        </div>
      </section>

      {/* ── HISTOIRE MARQUE ── */}
      <section className="py-16 sm:py-20 bg-background">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-16 items-center">

            {/* Image côté gauche */}
            <div className="relative h-72 sm:h-96 rounded-2xl overflow-hidden shadow-xl">
              <img
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80"
                alt="Histoire de Cauri SHOP"
                className="object-cover w-full h-full"
              />
              {/* Overlay avec icône cauri */}
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent flex items-end p-6">
                <div className="text-white">
                  <p className="font-bold text-lg">🐚 Le Cauri</p>
                  <p className="text-sm text-white/80">Premier symbole de confiance en Afrique</p>
                </div>
              </div>
            </div>

            {/* Texte côté droit */}
            <div>
              <span className="text-secondary text-sm font-bold uppercase tracking-widest">
                Notre Histoire
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-2 mb-4">
                Quand la Confiance<br />
                <span className="text-primary">Devient une Marque</span>
              </h2>
              <div className="space-y-4 text-muted text-sm sm:text-base leading-relaxed">
                <p>
                  Au cœur de l'Afrique, le <strong className="text-foreground">Cauri</strong> était bien plus 
                  qu'un simple coquillage. Première monnaie d'échange, il symbolisait la confiance absolue, 
                  la richesse et la valeur authentique entre les peuples.
                </p>
                <p>
                  Aujourd'hui, à l'ère du commerce en ligne, nous avons fait du Cauri notre emblème pour 
                  dire à nos clients : <strong className="text-primary">votre argent est en sécurité, 
                  votre valeur est préservée.</strong>
                </p>
                <p>
                  <strong className="text-foreground">Cauri SHOP</strong> n'est pas qu'une boutique en ligne. 
                  C'est un mouvement pour redonner confiance au consommateur africain et lui offrir 
                  l'Excellence Premium qu'il mérite.
                </p>
              </div>

              {/* Statistiques */}
              <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-border">
                <div className="text-center">
                  <p className="text-2xl font-extrabold text-primary">1000+</p>
                  <p className="text-xs text-muted mt-1">Clients satisfaits</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-extrabold text-primary">30j</p>
                  <p className="text-xs text-muted mt-1">Garantie remboursement</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-extrabold text-primary">4.9★</p>
                  <p className="text-xs text-muted mt-1">Note moyenne</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <FaqSection />

      {/* ── FINAL CTA ── */}
      <section className="bg-primary py-14 sm:py-20 relative overflow-hidden">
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
