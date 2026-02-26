import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import LanguageSwitcher from "../shared/LanguageSwitcher";
import { useLanguage } from "../../hooks/useLanguage";
import { Menu, X } from "lucide-react";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { t } = useLanguage();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleScrollTo = (id) => {
    if (location.pathname !== "/") {
      window.location.href = `/#${id}`;
      return;
    }
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 h-16 transition-all duration-300 ${
        isScrolled
          ? "bg-black/95 backdrop-blur-md border-b border-white/10"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
        <Link to="/" className="flex items-center">
          <img
            src="/logos/dash.png"
            alt="DASH.MA"
            className="h-8"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "https://picsum.photos/seed/dash/100/40";
            }}
          />
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          <button
            onClick={() => handleScrollTo("testimonials-section")}
            className="text-white/80 hover:text-white text-sm font-medium transition-colors"
          >
            {t("nav.testimonials")}
          </button>
          <button
            onClick={() => handleScrollTo("partners-section")}
            className="text-white/80 hover:text-white text-sm font-medium transition-colors"
          >
            {t("nav.partners")}
          </button>
          <button
            onClick={() => handleScrollTo("faq-section")}
            className="text-white/80 hover:text-white text-sm font-medium transition-colors"
          >
            {t("nav.qa")}
          </button>
          <Link
            to="/contact"
            className="text-white/80 hover:text-white text-sm font-medium transition-colors"
          >
            {t("nav.contact")}
          </Link>
        </div>

        <div className="hidden md:flex items-center gap-4">
          <LanguageSwitcher />
          <Link
            to="/start"
            className="bg-primary text-black rounded-full px-6 py-2.5 font-semibold text-sm hover:bg-primary-hover transition-transform hover:scale-105"
          >
            {t("hero.start_editing")}
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          className="md:hidden text-white p-2"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Nav Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-16 left-0 right-0 bg-black/95 backdrop-blur-md border-b border-white/10 p-4 flex flex-col gap-4">
          <button
            onClick={() => handleScrollTo("testimonials-section")}
            className="text-white/80 hover:text-white text-left py-2 font-medium"
          >
            {t("nav.testimonials")}
          </button>
          <button
            onClick={() => handleScrollTo("partners-section")}
            className="text-white/80 hover:text-white text-left py-2 font-medium"
          >
            {t("nav.partners")}
          </button>
          <button
            onClick={() => handleScrollTo("faq-section")}
            className="text-white/80 hover:text-white text-left py-2 font-medium"
          >
            {t("nav.qa")}
          </button>
          <Link
            to="/contact"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-white/80 hover:text-white text-left py-2 font-medium"
          >
            {t("nav.contact")}
          </Link>
          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <LanguageSwitcher />
            <Link
              to="/start"
              onClick={() => setIsMobileMenuOpen(false)}
              className="bg-primary text-black rounded-full px-6 py-2 font-semibold text-sm"
            >
              {t("hero.start_editing")}
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
