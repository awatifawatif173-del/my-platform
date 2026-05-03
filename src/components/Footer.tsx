import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-white border-t border-border">
      {/* Footer principal (Grid 4 colonnes) */}
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
          
          {/* Colonne 1 : Logo + Description + Badges */}
          <div>
            <Link to="/" className="flex items-center gap-2.5 mb-5 inline-flex">
              <img src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=128&q=80" alt="Cauri SHOP" width={44} height={44} className="w-11 h-11 object-contain rounded-md" />
              <div>
                <p className="text-foreground font-extrabold text-base tracking-tight leading-none mb-0.5">CAURI SHOP</p>
                <p className="text-secondary text-[9px] font-bold tracking-[0.16em] uppercase leading-none">L'Excellence Africaine</p>
              </div>
            </Link>
            <p className="text-muted text-sm font-medium leading-relaxed">
              L'Excellence Africaine. Produits premium sélectionnés, livrés avec confiance. Paiement à la livraison uniquement.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {["Authentique", "Paiement livraison", "30j Garantie"].map((badge, i) => (
                <span key={i} className="text-[10px] font-extrabold text-primary bg-primary/5 border border-primary/20 px-2.5 py-1 rounded-full uppercase tracking-wider">
                  {badge}
                </span>
              ))}
            </div>
          </div>
          
          {/* Colonne 2 : Boutique (Mobile : could be accordion, desktop : list) */}
          <div>
            <h3 className="font-extrabold text-foreground mb-4 sm:mb-5">Boutique</h3>
            <ul className="space-y-3">
              <li><Link to="/collections" className="text-muted hover:text-primary transition-colors text-sm font-medium">Tous les produits</Link></li>
              <li><Link to="/products/pack-premium-cauri" className="text-muted hover:text-primary transition-colors text-sm font-medium">Pack Éclat Premium</Link></li>
            </ul>
          </div>
          
          {/* Colonne 3 : Légal */}
          <div>
            <h3 className="font-extrabold text-foreground mb-4 sm:mb-5">Légal</h3>
            <ul className="space-y-3">
              <li><Link to="/privacy" className="text-muted hover:text-primary transition-colors text-sm font-medium">Politique de confidentialité</Link></li>
              <li><Link to="/terms" className="text-muted hover:text-primary transition-colors text-sm font-medium">Conditions générales</Link></li>
              <li><Link to="/shipping" className="text-muted hover:text-primary transition-colors text-sm font-medium">Politique de livraison</Link></li>
              <li><Link to="/about" className="text-muted hover:text-primary transition-colors text-sm font-medium">À propos de nous</Link></li>
            </ul>
          </div>
          
          {/* Colonne 4 : Support */}
          <div>
            <h3 className="font-extrabold text-foreground mb-4 sm:mb-5">Support</h3>
            <ul className="space-y-3">
              <li><Link to="/contact" className="text-muted hover:text-primary transition-colors text-sm font-medium">Nous contacter</Link></li>
              <li><a href="mailto:contact@caurishop.com" className="text-muted hover:text-primary transition-colors text-sm font-medium">contact@caurishop.com</a></li>
              <li><a href="https://wa.me/" className="text-muted hover:text-primary transition-colors text-sm font-medium">WhatsApp Assistance</a></li>
              <li className="text-muted text-sm font-medium flex gap-2"><span className="text-primary font-bold">✓</span> Livraison en Côte d'Ivoire</li>
              <li className="text-muted text-sm font-medium flex gap-2"><span className="text-primary font-bold">✓</span> Paiement à la réception</li>
            </ul>
          </div>

        </div>

        {/* Copyright */}
        <div className="mt-6 pt-6 border-t border-border text-center flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted font-bold">
            © {new Date().getFullYear()} Cauri SHOP. Tous droits réservés. L'Excellence Africaine.
          </p>
          <div className="flex gap-4">
             {/* Social icons could go here */}
          </div>
        </div>
      </div>
    </footer>
  );
}
