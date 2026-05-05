import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ShoppingCart } from 'lucide-react';

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolledPast, setIsScrolledPast] = useState(false);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      // Hide if scrolling down past 400px. Show if scrolling up.
      if (currentScrollY > 400 && currentScrollY > lastScrollY) {
        setIsScrolledPast(true);
      } else {
        setIsScrolledPast(false);
      }
      lastScrollY = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <header 
        id="smart-navbar" 
        className={`fixed z-50 top-1.5 left-1/2 -translate-x-1/2 w-[96%] max-w-5xl h-11 sm:h-12 border-t-2 border-t-[#3E2723] rounded-full flex items-center justify-between px-2 bg-[#F9F6F0]/95 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-transform duration-500 ease-in-out ${isScrolledPast ? '-translate-y-[150%]' : 'translate-y-0'}`}
      >
          {/* ── LEFT (Logo) ── */}
          <Link to="/" className="w-8 h-8 flex-shrink-0 rounded-full overflow-hidden border border-transparent hover:border-[#FF9800] transition-colors" aria-label="Cauri SHOP">
            <img
              src="https://i.ibb.co/Rpkh0mMN/A-professional-minimalist-202604221337.jpg"
              alt="Cauri SHOP"
              className="w-full h-full object-cover mix-blend-multiply"
            />
          </Link>

          {/* ── CENTER (Visible Nav Links) ── */}
          <nav className="flex-1 flex items-center justify-center gap-1 sm:gap-2 px-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden whitespace-nowrap font-sans">
            <Link to="/" className="relative group px-2 sm:px-3 py-1.5 rounded-full overflow-hidden transition-colors duration-300">
              <span className="absolute inset-0 w-full h-full bg-[#FF9800] rounded-full scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-400 ease-out z-0"></span>
              <span className="relative z-10 text-[10px] sm:text-xs font-bold text-[#3E2723] group-hover:text-white transition-colors duration-300">Accueil</span>
            </Link>
            <Link to="/collections" className="relative group px-2 sm:px-3 py-1.5 rounded-full overflow-hidden transition-colors duration-300">
              <span className="absolute inset-0 w-full h-full bg-[#FF9800] rounded-full scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-400 ease-out z-0"></span>
              <span className="relative z-10 text-[10px] sm:text-xs font-bold text-[#3E2723] group-hover:text-white transition-colors duration-300">Produits</span>
            </Link>
            <Link to="/about" className="relative group px-2 sm:px-3 py-1.5 rounded-full overflow-hidden transition-colors duration-300">
              <span className="absolute inset-0 w-full h-full bg-[#FF9800] rounded-full scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-400 ease-out z-0"></span>
              <span className="relative z-10 text-[10px] sm:text-xs font-bold text-[#3E2723] group-hover:text-white transition-colors duration-300">Histoire</span>
            </Link>
            <Link to="/contact" className="relative group px-2 sm:px-3 py-1.5 rounded-full overflow-hidden transition-colors duration-300">
              <span className="absolute inset-0 w-full h-full bg-[#FF9800] rounded-full scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-400 ease-out z-0"></span>
              <span className="relative z-10 text-[10px] sm:text-xs font-bold text-[#3E2723] group-hover:text-white transition-colors duration-300">Contact</span>
            </Link>
          </nav>

          {/* ── RIGHT (Hamburger Menu) ── */}
          <div className="w-8 h-8 flex-shrink-0 flex items-center justify-end text-[#3E2723]">
            <button
              aria-label="Menu"
              className="p-1 rounded-full hover:bg-black/5 transition-colors"
              onClick={() => setIsMenuOpen(true)}
            >
              {/* Very minimal 3 lines hamburger */}
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
      </header>

      {/* ── MOBILE MENU OVERLAY ── */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[100] flex">
          {/* Overlay background */}
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm" 
            onClick={() => setIsMenuOpen(false)}
          />
          
          {/* Drawer */}
          <div className="relative w-full max-w-sm bg-[#F9F6F0] h-full shadow-2xl flex flex-col ml-auto animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between p-4 border-b border-black/5">
              <img
                src="https://i.ibb.co/Rpkh0mMN/A-professional-minimalist-202604221337.jpg"
                alt="Cauri SHOP"
                className="h-10 w-auto object-contain mix-blend-multiply"
              />
              <button 
                onClick={() => setIsMenuOpen(false)}
                className="p-2 rounded-xl text-[#3E2723] hover:bg-black/5 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex flex-col p-6 gap-6 overflow-y-auto">
              <nav className="flex flex-col gap-4 font-sans">
                <Link to="/" onClick={() => setIsMenuOpen(false)} className="text-lg font-bold text-[#3E2723] hover:text-[#FF9800] transition-colors">
                  Accueil
                </Link>
                <Link to="/collections" onClick={() => setIsMenuOpen(false)} className="text-lg font-bold text-[#3E2723] hover:text-[#FF9800] transition-colors">
                  Nos Produits
                </Link>
                <Link to="/about" onClick={() => setIsMenuOpen(false)} className="text-lg font-bold text-[#3E2723] hover:text-[#FF9800] transition-colors">
                  Notre Histoire
                </Link>
                <Link to="/contact" onClick={() => setIsMenuOpen(false)} className="text-lg font-bold text-[#3E2723] hover:text-[#FF9800] transition-colors">
                  Contact
                </Link>
                <Link to="/cart" onClick={() => setIsMenuOpen(false)} className="mt-2 bg-[#FF9800] text-white text-center rounded-full py-3 text-sm font-semibold shadow-sm">
                  Voir le Panier
                </Link>
              </nav>

              <div className="mt-8 pt-8 border-t border-black/5">
                <h3 className="font-extrabold text-[#3E2723] mb-4">À propos de CAURI SHOP</h3>
                <p className="text-sm text-[#3E2723]/80 mb-4 leading-relaxed font-medium">
                  L'Excellence Africaine. Des produits authentiques livrés partout en Côte d'Ivoire. Nous mettons un point d'honneur à satisfaire nos clients avec un service de qualité et un paiement sécurisé à la réception.
                </p>
                <div className="bg-white/50 p-4 rounded-2xl border border-black/5">
                  <p className="text-xs font-bold text-green-600 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                    Support : 24/7 sur WhatsApp
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
