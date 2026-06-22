import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useStorefrontChrome, BrandedTicker } from './StorefrontChrome';

const NAV_LINKS = [
  { to: '/', label: 'Accueil', match: (p: string) => p === '/' },
  { to: '/collections', label: 'Produits', match: (p: string) => p.startsWith('/collections') || p.startsWith('/products/') },
  { to: '/about', label: 'Histoire', match: (p: string) => p.startsWith('/about') },
  { to: '/contact', label: 'Contact', match: (p: string) => p.startsWith('/contact') },
];

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { hideNav } = useStorefrontChrome();

  // Close drawer on route change
  useEffect(() => { setIsMenuOpen(false); }, [pathname]);

  // Lock body scroll when drawer open (mobile UX)
  useEffect(() => {
    if (!isMenuOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; };
  }, [isMenuOpen]);

  return (
    <>
      <header className="relative w-full bg-[#FF9800] py-2 sm:py-3 z-50 flex justify-center">
        <div className="w-[96%] max-w-5xl h-9 sm:h-10 md:h-11 border border-transparent rounded-full flex items-center justify-between px-2 bg-[#F9F6F0]/95 backdrop-blur-xl shadow-sm">
          {/* ── LEFT (Logo) ── */}
          <Link
            to="/"
            className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0 rounded-full overflow-hidden border border-transparent hover:border-[#FF9800] transition-colors"
            aria-label="Cauri SHOP — Accueil"
          >
            <img
              src="https://i.ibb.co/Rpkh0mMN/A-professional-minimalist-202604221337.jpg"
              alt="Cauri SHOP"
              className="w-full h-full object-cover mix-blend-multiply"
            />
          </Link>

          {/* ── CENTER — nav links, OR branded phrases when the page hides the nav ── */}
          {hideNav ? (
            <BrandedTicker />
          ) : (
            <nav
              className="flex-1 flex items-center justify-center gap-0.5 sm:gap-1.5 px-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden whitespace-nowrap font-sans"
              aria-label="Navigation principale"
            >
              {NAV_LINKS.map(({ to, label, match }) => {
                const isActive = match(pathname);
                return (
                  <Link
                    key={to}
                    to={to}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'px-2.5 py-[3px] rounded-md text-[10px] sm:text-xs md:text-[13px] font-bold transition-all duration-200',
                      isActive
                        ? 'bg-[#FF9800] text-white shadow-sm shadow-[#FF9800]/30'
                        : 'text-[#3E2723] hover:bg-[#FF9800]/15 hover:text-[#3E2723]',
                    ].join(' ')}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* ── RIGHT (Hamburger Menu) ── */}
          <div className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0 flex items-center justify-end text-[#3E2723]">
            <button
              aria-label="Ouvrir le menu"
              aria-expanded={isMenuOpen}
              className="p-1 rounded-full hover:bg-black/5 transition-colors active:scale-95"
              onClick={() => setIsMenuOpen(true)}
            >
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* WAVE DIVIDER (Animated) */}
        <div className="absolute bottom-0 translate-y-[98%] left-0 w-full z-20 pointer-events-none animate-wave-float">
          <svg className="block w-full h-4 sm:h-5 text-[#FF9800] fill-current" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity=".25" />
            <path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39,116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-23.89V0Z" />
          </svg>
        </div>
      </header>

      {/* ── MOBILE MENU OVERLAY ── */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[100] flex" role="dialog" aria-modal="true" aria-label="Menu de navigation">
          {/* Overlay background */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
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
                aria-label="Fermer le menu"
                className="p-2 rounded-xl text-[#3E2723] hover:bg-black/5 transition-colors active:scale-95"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex flex-col p-6 gap-6 overflow-y-auto">
              <nav className="flex flex-col gap-1.5 font-sans" aria-label="Menu mobile">
                {NAV_LINKS.map(({ to, label, match }) => {
                  const isActive = match(pathname);
                  return (
                    <Link
                      key={to}
                      to={to}
                      aria-current={isActive ? 'page' : undefined}
                      className={[
                        'text-base font-bold rounded-xl px-4 py-3 transition-colors',
                        isActive
                          ? 'bg-[#FF9800] text-white shadow-md shadow-[#FF9800]/30'
                          : 'text-[#3E2723] hover:bg-black/5',
                      ].join(' ')}
                    >
                      {label}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-2 pt-6 border-t border-black/5">
                <h3 className="font-extrabold text-[#3E2723] mb-3 text-sm uppercase tracking-wider">À propos de CAURI SHOP</h3>
                <p className="text-sm text-[#3E2723]/80 mb-4 leading-relaxed font-medium">
                  L'Excellence Africaine. Des produits authentiques livrés partout sur le continent. Service client de qualité, paiement sécurisé à la réception.
                </p>
                <div className="bg-white/60 p-4 rounded-2xl border border-black/5">
                  <p className="text-xs font-bold text-green-600 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    Support 24/7 sur WhatsApp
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
