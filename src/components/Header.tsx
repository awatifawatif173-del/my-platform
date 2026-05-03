import { Link } from 'react-router-dom';
import { ShoppingBag, Menu } from 'lucide-react';

export function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-border shadow-sm">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── LOGO (gauche) ── */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group" aria-label="Cauri SHOP">
            <img
              src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=128&q=80" // Placeholder for logo
              alt="Cauri SHOP"
              width={44}
              height={44}
              className="w-11 h-11 object-contain drop-shadow-sm group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col justify-center">
              <p className="text-foreground font-extrabold text-sm sm:text-base tracking-tight leading-none mb-0.5">
                CAURI SHOP
              </p>
              <p className="text-secondary text-[9px] font-bold tracking-[0.16em] uppercase leading-none">
                L'Excellence Africaine
              </p>
            </div>
          </Link>

          {/* ── NAVIGATION DESKTOP (droite) ── */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-muted hover:text-primary text-sm font-bold transition-colors">
              Accueil
            </Link>
            <Link to="/collections" className="text-muted hover:text-primary text-sm font-bold transition-colors">
              Boutique
            </Link>
            <Link to="/about" className="text-muted hover:text-primary text-sm font-bold transition-colors">
              À propos
            </Link>
            <Link to="/contact" className="text-muted hover:text-primary text-sm font-bold transition-colors">
              Contact
            </Link>
          </nav>

          {/* ── ACTIONS (icônes droite) ── */}
          <div className="flex items-center gap-3">
            {/* Panier */}
            <button
              aria-label="Panier (0 articles)"
              className="relative p-2 rounded-xl hover:bg-surface-rose transition-colors text-foreground"
            >
              <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="absolute -top-1 -right-1 bg-secondary text-secondary-foreground text-[10px] font-extrabold w-4 h-4 flex items-center justify-center rounded-full">0</span>
            </button>

            {/* Menu hamburger (mobile seulement) */}
            <button
              aria-label="Menu"
              className="md:hidden p-2 rounded-xl hover:bg-surface-rose transition-colors text-foreground"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
}
