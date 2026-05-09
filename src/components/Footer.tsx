import { useState, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { fetchStoreConfig } from '../lib/storefront-products';

/* ──────────────────────────────────────────────────
   Premium inline SVG icons. Using these instead of an
   icon library lets us hand-tune stroke weights and
   embed the brand's amber accent directly.
   ────────────────────────────────────────────────── */

function IconBoutique({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9l1.5-5h15L21 9" />
      <path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9" />
      <path d="M3 9h18" />
      <path d="M9 13a3 3 0 0 0 6 0" />
    </svg>
  );
}

function IconLegal({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2l8 4v6c0 5-3.5 9.4-8 10-4.5-.6-8-5-8-10V6l8-4z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function IconSupport({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function IconChevron({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

/* ─── Social icons (WhatsApp, Instagram, Email) ─────────────── */

function SocialWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
      <path d="M17.6 14.2c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6.1-.1.3-.3.4-.5.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.1-.7-1.7-1-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4 0 1.4 1 2.8 1.2 3 .1.2 2 3 4.8 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.7-.7 1.9-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3z" />
      <path d="M20.5 3.5A11.94 11.94 0 0 0 12 0C5.4 0 .1 5.3.1 11.9c0 2.1.6 4.1 1.6 5.9L0 24l6.4-1.7c1.7.9 3.6 1.4 5.6 1.4C18.6 23.7 24 18.4 24 11.8c0-3.2-1.2-6.1-3.5-8.3zM12 21.7c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.85 9.85 0 0 1-1.5-5.2c0-5.5 4.4-9.9 9.9-9.9 2.6 0 5.1 1 7 2.9 1.9 1.9 2.9 4.4 2.9 7 0 5.4-4.5 9.8-10 9.8z" />
    </svg>
  );
}

function SocialInstagram() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r=".75" fill="currentColor" stroke="none" />
    </svg>
  );
}

function SocialMail() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
      <path d="m22 8-10 7L2 8" />
    </svg>
  );
}

/* ──────────────────────────────────────────────────
   Footer component
   ────────────────────────────────────────────────── */

export function Footer() {
  const year = new Date().getFullYear();
  const [social, setSocial] = useState({ whatsapp: '', instagram: '', email: '' });

  useEffect(() => {
    fetchStoreConfig().then((cfg) => {
      if (cfg) setSocial({ whatsapp: cfg.whatsapp, instagram: cfg.instagram, email: cfg.email });
    }).catch(() => {});
  }, []);

  const waHref = social.whatsapp
    ? `https://wa.me/${social.whatsapp.replace(/[^0-9]/g, '')}`
    : 'https://wa.me/';
  const igHref = social.instagram
    ? `https://instagram.com/${social.instagram}`
    : 'https://instagram.com/';
  const emailHref = social.email ? `mailto:${social.email}` : 'mailto:contact@caurishop.com';

  return (
    <footer className="relative bg-white border-t border-border">
      {/* Hairline gradient accent — premium signal */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#FF9800]/60 to-transparent"
      />

      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 lg:pt-14 lg:pb-10">
        {/* ── Brand row (full-width above the columns) ── */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 pb-8 mb-8 border-b border-border/70">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center mb-4" aria-label="Cauri SHOP — Accueil">
              <img
                src="https://i.ibb.co/Rpkh0mMN/A-professional-minimalist-202604221337.jpg"
                alt="Cauri SHOP"
                className="h-12 md:h-14 w-auto object-contain mix-blend-multiply drop-shadow-sm"
              />
            </Link>
            <p className="text-muted text-sm font-medium leading-relaxed">
              L'Excellence Africaine. Produits premium sélectionnés, livrés avec confiance.
              Paiement à la livraison uniquement.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {['Authentique', 'Paiement livraison', '30j Garantie'].map((badge) => (
              <span
                key={badge}
                className="text-[10px] font-extrabold text-primary bg-primary/5 border border-primary/20 px-2.5 py-1 rounded-full uppercase tracking-wider"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>

        {/* ── 3-column horizontal grid (Boutique · Légal · Support) ── */}
        <div className="grid grid-cols-3 gap-3 sm:gap-10">

          {/* Colonne 1 : Boutique */}
          <FooterColumn icon={<IconBoutique />} title="Boutique">
            <FooterLink to="/collections">Tous les produits</FooterLink>
            <FooterLink to="/products/pack-premium-cauri">Pack Éclat Premium</FooterLink>
            <FooterLink to="/about">Notre histoire</FooterLink>
          </FooterColumn>

          {/* Colonne 2 : Légal */}
          <FooterColumn icon={<IconLegal />} title="Légal">
            <FooterLink to="/privacy">Politique de confidentialité</FooterLink>
            <FooterLink to="/terms">Conditions générales</FooterLink>
            <FooterLink to="/shipping">Politique de livraison</FooterLink>
            <FooterLink to="/returns">Retours & remboursement</FooterLink>
          </FooterColumn>

          {/* Colonne 3 : Support */}
          <FooterColumn icon={<IconSupport />} title="Support">
            <FooterLink to="/contact">Nous contacter</FooterLink>
            <FooterExternal href={emailHref}>{social.email || 'contact@caurishop.com'}</FooterExternal>
            <FooterExternal href={waHref} highlight>
              WhatsApp Assistance
            </FooterExternal>
            <li className="flex items-center gap-2 text-sm text-muted font-medium">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Service client 24/7
            </li>
          </FooterColumn>
        </div>

        {/* ── Bottom strip: copyright + socials ── */}
        <div className="mt-10 pt-6 border-t border-border/70 flex flex-col-reverse sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted font-bold text-center sm:text-left">
            © {year} Cauri SHOP. Tous droits réservés. <span className="text-[#FF9800]">L'Excellence Africaine.</span>
          </p>
          <div className="flex items-center gap-2">
            <SocialBtn href={waHref} label="WhatsApp"><SocialWhatsApp /></SocialBtn>
            <SocialBtn href={igHref} label="Instagram"><SocialInstagram /></SocialBtn>
            <SocialBtn href={emailHref} label="Email"><SocialMail /></SocialBtn>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ──────────────────────────────────────────────────
   Sub-components
   ────────────────────────────────────────────────── */

function FooterColumn({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 sm:gap-2.5 mb-3 sm:mb-4">
        <span className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#FF9800]/10 text-[#FF9800] border border-[#FF9800]/15 shadow-sm">
          {icon}
        </span>
        <h3 className="font-extrabold text-foreground text-[11px] sm:text-base uppercase tracking-wider">
          {title}
        </h3>
      </div>
      <ul className="space-y-1.5 sm:space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="group inline-flex items-center gap-1 sm:gap-1.5 text-muted hover:text-primary transition-colors text-[10px] sm:text-sm font-medium"
      >
        <span className="hidden sm:block opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 text-[#FF9800]">
          <IconChevron />
        </span>
        <span>{children}</span>
      </Link>
    </li>
  );
}

function FooterExternal({
  href,
  children,
  highlight = false,
}: {
  href: string;
  children: ReactNode;
  highlight?: boolean;
}) {
  return (
    <li>
      <a
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
        className={[
          'group inline-flex items-center gap-1 sm:gap-1.5 transition-colors text-[10px] sm:text-sm font-medium',
          highlight ? 'text-[#FF9800] hover:text-primary' : 'text-muted hover:text-primary',
        ].join(' ')}
      >
        <span className="hidden sm:block opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 text-[#FF9800]">
          <IconChevron />
        </span>
        <span>{children}</span>
      </a>
    </li>
  );
}

function SocialBtn({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  const isExternal = href.startsWith('http');
  return (
    <a
      href={href}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-border text-muted hover:text-white hover:bg-[#FF9800] hover:border-[#FF9800] transition-all duration-200 active:scale-95"
    >
      {children}
    </a>
  );
}
