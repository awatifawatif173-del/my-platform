import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function AboutPage() {
  return (
    <div>
      <section className="bg-primary py-16 sm:py-20 text-center text-white">
         <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold mb-4">L'Excellence Africaine</h1>
            <p className="text-white/80 max-w-xl mx-auto">Quand la confiance devient une marque.</p>
         </div>
      </section>

      <section className="py-16 sm:py-20 bg-background">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-16 items-center mb-20">
            <div className="relative h-72 sm:h-96 rounded-2xl overflow-hidden shadow-xl">
              <img
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80"
                alt="Histoire de Cauri SHOP"
                className="object-cover w-full h-full"
              />
            </div>
            <div>
              <span className="text-secondary text-sm font-bold uppercase tracking-widest">L'Origine</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-2 mb-4">La naissance d'un symbole</h2>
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
              </div>
            </div>
          </div>

          <div className="mb-20 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-10">Nos 3 Piliers</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
               <div className="bg-white p-8 rounded-2xl shadow-sm border border-border">
                  <div className="text-4xl mb-4">🤝</div>
                  <h3 className="font-bold text-foreground text-xl mb-2">Confiance Absolue</h3>
                  <p className="text-muted text-sm">Le Cauri comme symbole intemporel de notre intégrité et de notre engagement.</p>
               </div>
               <div className="bg-white p-8 rounded-2xl shadow-sm border border-border">
                  <div className="text-4xl mb-4">🏆</div>
                  <h3 className="font-bold text-foreground text-xl mb-2">Qualité Premium</h3>
                  <p className="text-muted text-sm">Des produits méticuleusement sélectionnés, testés pour garantir votre satisfaction totale.</p>
               </div>
               <div className="bg-white p-8 rounded-2xl shadow-sm border border-border">
                  <div className="text-4xl mb-4">🛡️</div>
                  <h3 className="font-bold text-foreground text-xl mb-2">Zéro Risque</h3>
                  <p className="text-muted text-sm">Paiement à la livraison et garantie 30 jours, c'est notre garantie sans stress.</p>
               </div>
            </div>
          </div>

          <div className="text-center bg-cauri-cream p-10 sm:p-16 rounded-3xl border border-border">
            <p className="text-xl sm:text-2xl font-bold text-foreground italic mb-8">
              "Nous ne vendons pas des produits, nous vendons la tranquillité d'esprit."
            </p>
            <Link
              to="/collections"
              className="inline-flex items-center gap-2 bg-primary text-white font-bold px-8 py-4 rounded-xl hover:bg-primary/90 transition-all hover:scale-105"
            >
              Découvrir nos produits <ArrowRight className="w-5 h-5"/>
            </Link>
          </div>

        </div>
      </section>
    </div>
  );
}
