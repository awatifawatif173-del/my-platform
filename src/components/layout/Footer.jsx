import { Link } from "react-router-dom";
import { useLanguage } from "../../hooks/useLanguage";

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-dark-elevated border-t border-dark-border py-16">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-12">
        <div>
          <img
            src="/logos/dash.png"
            alt="DASH.MA"
            className="h-10 mb-6"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "https://picsum.photos/seed/dash/100/40";
            }}
          />
          <p className="text-muted text-sm leading-relaxed max-w-sm">
            {t("hero.subtitle")}
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <h4 className="text-white font-bold mb-2">Platform</h4>
          <Link
            to="/"
            className="text-muted hover:text-primary transition-colors text-sm"
          >
            Home
          </Link>
          <Link
            to="/pricing"
            className="text-muted hover:text-primary transition-colors text-sm"
          >
            Pricing
          </Link>
          <Link
            to="/contact"
            className="text-muted hover:text-primary transition-colors text-sm"
          >
            Contact
          </Link>
          <Link
            to="/team"
            className="text-muted hover:text-primary transition-colors text-sm"
          >
            Join the Team
          </Link>
        </div>

        <div className="flex flex-col gap-4">
          <h4 className="text-white font-bold mb-2">Follow Us</h4>
          <div className="flex items-center gap-4">
            <a
              href="#"
              className="w-10 h-10 rounded-full bg-dark-card border border-dark-border flex items-center justify-center text-muted hover:text-primary hover:border-primary transition-all"
            >
              IG
            </a>
            <a
              href="#"
              className="w-10 h-10 rounded-full bg-dark-card border border-dark-border flex items-center justify-center text-muted hover:text-primary hover:border-primary transition-all"
            >
              YT
            </a>
            <a
              href="#"
              className="w-10 h-10 rounded-full bg-dark-card border border-dark-border flex items-center justify-center text-muted hover:text-primary hover:border-primary transition-all"
            >
              WA
            </a>
            <a
              href="#"
              className="w-10 h-10 rounded-full bg-dark-card border border-dark-border flex items-center justify-center text-muted hover:text-primary hover:border-primary transition-all"
            >
              TK
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 mt-16 pt-8 border-t border-dark-border flex flex-col md:flex-row items-center justify-between">
        <p className="text-muted text-sm">
          © {new Date().getFullYear()} Dash.ma. All rights reserved.
        </p>
        <div className="flex items-center gap-4 mt-4 md:mt-0">
          <Link
            to="/privacy"
            className="text-muted hover:text-white text-sm transition-colors"
          >
            Privacy Policy
          </Link>
          <Link
            to="/terms"
            className="text-muted hover:text-white text-sm transition-colors"
          >
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}
