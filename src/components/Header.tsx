import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-border shadow-sm">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="flex items-center justify-between h-12 sm:h-14">

          {/* ── LOGO (gauche) ── */}
          <Link to="/" className="flex items-center gap-2 shrink-0 group" aria-label="Cauri SHOP">
            <img
              src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=128&q=80" // Placeholder for logo
              alt="Cauri SHOP"
              width={32}
              height={32}
              className="w-8 h-8 object-contain drop-shadow-sm group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col justify-center">
              <p className="text-foreground font-extrabold text-[11px] sm:text-xs tracking-tight leading-none mb-0.5">
                CAURI SHOP
              </p>
              <p className="text-secondary text-[7px] sm:text-[8px] font-bold tracking-[0.16em] uppercase leading-none">
                L'Excellence Africaine
              </p>
            </div>
          </Link>

          {/* ── NAVIGATION DESKTOP (centrée) ── */}
          <nav className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-6 lg:gap-8">
            <Link to="/" className="text-muted hover:text-primary text-[13px] font-bold transition-colors">
              Accueil
            </Link>
            <Link to="/collections" className="text-muted hover:text-primary text-[13px] font-bold transition-colors">
              Boutique
            </Link>
            <Link to="/about" className="text-muted hover:text-primary text-[13px] font-bold transition-colors">
              À propos
            </Link>
            <Link to="/contact" className="text-muted hover:text-primary text-[13px] font-bold transition-colors">
              Contact
            </Link>
          </nav>

          {/* ── ACTIONS (icônes droite) ── */}
          <div className="flex items-center gap-2">
            {/* Menu hamburger (mobile seulement) */}
            <button
              aria-label="Menu"
              className="md:hidden p-1.5 rounded-lg hover:bg-surface-rose transition-colors text-foreground"
              onClick={() => setIsMenuOpen(true)}
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>

        </div>
      </div>

      {/* ── MOBILE MENU OVERLAY ── */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Overlay background */}
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm" 
            onClick={() => setIsMenuOpen(false)}
          />
          
          {/* Drawer */}
          <div className="relative w-full max-w-sm bg-white h-full shadow-2xl flex flex-col ml-auto animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <span className="font-extrabold text-foreground text-lg">Menu principal</span>
              <button 
                onClick={() => setIsMenuOpen(false)}
                className="p-2 rounded-xl hover:bg-surface-rose text-muted transition-colors bg-surface-rose/50"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex flex-col p-6 gap-6 overflow-y-auto">
              <nav className="flex flex-col gap-4">
                <Link to="/" onClick={() => setIsMenuOpen(false)} className="text-lg font-bold text-foreground hover:text-primary transition-colors">
                  Accueil
                </Link>
                <Link to="/collections" onClick={() => setIsMenuOpen(false)} className="text-lg font-bold text-foreground hover:text-primary transition-colors">
                  Boutique
                </Link>
                <Link to="/about" onClick={() => setIsMenuOpen(false)} className="text-lg font-bold text-foreground hover:text-primary transition-colors">
                  Notre histoire
                </Link>
                <Link to="/contact" onClick={() => setIsMenuOpen(false)} className="text-lg font-bold text-foreground hover:text-primary transition-colors">
                  Contact
                </Link>
              </nav>

              <div className="mt-8 pt-8 border-t border-border">
                <h3 className="font-extrabold text-foreground mb-4">À propos de CAURI SHOP</h3>
                <p className="text-sm text-muted mb-4 leading-relaxed font-medium">
                  L'Excellence Africaine. Des produits authentiques livrés partout en Côte d'Ivoire. Nous mettons un point d'honneur à satisfaire nos clients avec un service de qualité et un paiement sécurisé à la réception.
                </p>
                <div className="bg-surface-rose p-4 rounded-2xl border border-border">
                  <p className="text-xs font-bold text-success flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
                    Support : 24/7 sur WhatsApp
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
