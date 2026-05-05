import React, { useState } from 'react';
import { Product } from '../lib/products';
import { Link } from 'react-router-dom';

export function ProductTemplate({ product }: { product?: Product }) {
  // Using dynamic data fallback for right now as per the placeholder
  const placeholderProducts = [
    { title: "1 Unité", subtitle: "Découverte · 1 mois", price: 15000, savings: 4000 },
    { title: "2 Unités", subtitle: "Le plus populaire · 2 mois", price: 25000, savings: 13000, badge: "Le plus choisi" },
    { title: "3 Unités", subtitle: "Meilleure valeur · 3 mois + cadeau", price: 35000, savings: 22000, badge: "Meilleure économie" }
  ];
  
  const [selectedOffer, setSelectedOffer] = useState(1); // 0, 1, or 2
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="bg-[#F9F6F0] rounded-[16px] p-0 font-sans text-[#3E2723] overflow-hidden w-full max-w-6xl mx-auto">
      
      {/* Wave Header */}
      <div className="bg-[#FF9800] px-3 py-2 relative">
        <div className="bg-[#F9F6F0] h-9 rounded-full flex items-center px-1.5 gap-1 max-w-3xl mx-auto w-full justify-between sm:justify-start">
          <div className="w-7 h-7 rounded-full bg-[#3E2723] shrink-0 flex items-center justify-center">
            <div className="w-3.5 h-3.5 rounded-full bg-[#FF9800]"></div>
          </div>
          <div className="flex-1 flex items-center justify-center gap-1 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Link to="/" className="text-[11px] font-medium text-[#3E2723] px-2 py-1 flex-shrink-0">Accueil</Link>
            <Link to="/collections" className="text-[11px] font-medium text-white px-2 py-1 bg-[#FF9800] rounded-md flex-shrink-0">Produits</Link>
            <Link to="/about" className="text-[11px] font-medium text-[#3E2723] px-2 py-1 flex-shrink-0">Histoire</Link>
            <Link to="/contact" className="text-[11px] font-medium text-[#3E2723] px-2 py-1 flex-shrink-0">Contact</Link>
          </div>
          <div className="w-6 h-6 flex flex-col justify-center gap-[3px] px-1 shrink-0">
            <div className="h-[1.5px] bg-[#3E2723] rounded-sm"></div>
            <div className="h-[1.5px] bg-[#3E2723] rounded-sm"></div>
            <div className="h-[1.5px] bg-[#3E2723] rounded-sm"></div>
          </div>
        </div>
      </div>
      <svg viewBox="0 0 680 24" preserveAspectRatio="none" className="block w-full h-[18px] -mt-[2px]">
        <path d="M0,0 L680,0 L680,12 Q510,28 340,12 Q170,-4 0,12 Z" fill="#FF9800"/>
      </svg>

      <div className="px-3.5 pt-1 pb-4.5 max-w-5xl mx-auto">
        
        {/* Main Grid container */}
        <div className="grid grid-cols-1 md:grid-cols-[0.85fr_1fr] gap-4 md:gap-6 lg:gap-8 mt-2">
          
          {/* Left Column (Images) */}
          <div className="w-full mx-auto md:max-w-full">
            <div className="aspect-square bg-[#F9F6F0] border border-[#3E2723]/10 rounded-[16px] flex items-center justify-center relative overflow-hidden">
              <div className="absolute top-2 left-2 bg-[#3E2723] text-[#F9F6F0] text-[11px] font-medium px-2 py-1 rounded-full z-10">-40%</div>
              
              {/* Product Image / Fallback to SVG placeholder */}
              {product?.heroImage ? (
                <img src={product.heroImage} alt={product.nameFr} className="w-full h-full object-cover" />
              ) : (
                <svg viewBox="0 0 100 140" className="w-[55%] h-auto relative z-0">
                  <ellipse cx="50" cy="128" rx="28" ry="3" fill="rgba(62,39,35,0.08)"/>
                  <rect x="42" y="14" width="16" height="14" rx="2" fill="#3E2723"/>
                  <rect x="40" y="26" width="20" height="6" rx="1" fill="#3E2723"/>
                  <path d="M28,40 Q28,34 34,34 L66,34 Q72,34 72,40 L72,118 Q72,126 64,126 L36,126 Q28,126 28,118 Z" fill="#3E2723"/>
                  <rect x="34" y="60" width="32" height="46" rx="3" fill="#F9F6F0"/>
                  <rect x="38" y="68" width="24" height="2" rx="1" fill="#3E2723"/>
                  <rect x="40" y="74" width="20" height="1.5" rx="1" fill="#FF9800"/>
                  <circle cx="50" cy="90" r="6" fill="#FF9800"/>
                  <rect x="40" y="100" width="20" height="1" fill="rgba(62,39,35,0.4)"/>
                  <rect x="42" y="103" width="16" height="1" fill="rgba(62,39,35,0.4)"/>
                </svg>
              )}
            </div>
            
            {/* Thumbnail Grid */}
            <div className="grid grid-cols-4 gap-1.5 mt-2">
              <div className="aspect-square bg-[#F9F6F0] border-2 border-[#FF9800] rounded-[10px] flex items-center justify-center cursor-pointer">
                <div className="w-3 h-[22px] bg-[#3E2723] rounded-b-[4px] rounded-t-[2px] relative"><div className="absolute -top-1 left-[3px] w-1.5 h-1 bg-[#3E2723]"></div></div>
              </div>
              <div className="aspect-square bg-[#F9F6F0] border border-[#3E2723]/10 rounded-[10px] flex items-center justify-center cursor-pointer">
                <div className="w-[18px] h-[18px] rounded-full bg-[#FF9800] opacity-60"></div>
              </div>
              <div className="aspect-square bg-[#F9F6F0] border border-[#3E2723]/10 rounded-[10px] flex items-center justify-center cursor-pointer">
                <div className="w-4 h-5 bg-[#3E2723] rounded-b-[4px] rounded-t-full opacity-70"></div>
              </div>
              <div className="aspect-square bg-[#F9F6F0] border border-[#3E2723]/10 rounded-[10px] flex items-center justify-center cursor-pointer">
                <div className="flex gap-[2px]"><div className="w-2 h-4 bg-[#3E2723] rounded-sm opacity-50"></div><div className="w-2 h-5 bg-[#FF9800] rounded-sm opacity-70"></div></div>
              </div>
            </div>
          </div>

          {/* Right Column (Info) */}
          <div className="flex flex-col gap-2.5 min-w-0 w-full mx-auto md:max-w-full">
            
            {/* Status Badges */}
            <div className="flex gap-1.5 items-center">
              <span className="text-[11px] font-medium text-[#3E2723] bg-[#3E2723]/10 px-2 py-1 rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D32] inline-block"></span>En stock
              </span>
              <span className="text-[11px] font-medium text-white bg-[#FF9800] px-2 py-1 rounded-full">Offre 48h</span>
            </div>

            {/* Title & Subtitle */}
            <div>
              <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-medium text-[#3E2723] m-0 leading-[1.2]">
                {product?.nameFr || "Sérum Éclat — Cauri Glow"}
              </h1>
              <p className="text-xs sm:text-sm text-[#3E2723]/70 mt-1 leading-[1.5]">
                {product?.heroSubheadline || "Hydratation profonde · Huile de baobab & karité · Formule premium 30 ml"}
              </p>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#3E2723]">
              <span className="text-[#FF9800] text-[13px] tracking-widest">★★★★★</span>
              <span className="font-medium">4.8</span>
              <span className="text-[#3E2723]/60">· {product?.reviewCount || 312} avis vérifiés</span>
            </div>

            <div className="text-[11px] sm:text-xs font-medium text-[#3E2723]/70 tracking-wide mt-0.5">Choisissez votre offre :</div>

            {/* Bundle Options */}
            <div className="flex flex-col gap-2">
              {placeholderProducts.map((offer, idx) => {
                const isSelected = selectedOffer === idx;
                return (
                  <div 
                    key={idx}
                    onClick={() => setSelectedOffer(idx)}
                    className={`relative rounded-[14px] p-2.5 flex items-center gap-2.5 cursor-pointer transition-colors ${isSelected ? 'bg-[#FF9800]/10 border-2 border-[#3E2723]' : 'bg-white border border-[#3E2723]/15'}`}
                  >
                    {offer.badge && (
                      <div className="absolute -top-2.5 right-3 bg-[#FF9800] text-white text-[10px] sm:text-[11px] font-medium px-2 py-[2px] rounded-full z-10 leading-none">
                        {offer.badge}
                      </div>
                    )}
                    <div className={`w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center ${isSelected ? 'border-2 border-[#FF9800]' : 'border-[1.5px] border-[#3E2723]/30'}`}>
                      {isSelected && <div className="w-2 h-2 rounded-full bg-[#FF9800]"></div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] sm:text-sm font-medium text-[#3E2723] leading-tight">{offer.title}</div>
                      <div className="text-[11px] sm:text-xs text-[#3E2723]/70 truncate leading-tight">{offer.subtitle}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[14px] sm:text-[15px] font-medium text-[#3E2723] leading-none mb-1">
                        {offer.price.toLocaleString('fr-FR')} <span className="text-[10px] sm:text-[11px] text-[#3E2723]/60">FCFA</span>
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-[#2E7D32] leading-none">Économisez {offer.savings.toLocaleString('fr-FR')}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quanity & Add to Cart */}
            <div className="flex gap-2 items-stretch mt-1">
              <div className="flex items-center bg-white border border-[#3E2723]/15 rounded-xl px-1">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-7 h-7 flex items-center justify-center text-[#3E2723] text-base rounded-lg border-none bg-transparent cursor-pointer hover:bg-black/5"
                >−</button>
                <span className="text-[13px] font-medium text-[#3E2723] min-w-[18px] text-center">{quantity}</span>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-7 h-7 flex items-center justify-center text-[#3E2723] text-base rounded-lg border-none bg-transparent cursor-pointer hover:bg-black/5"
                >+</button>
              </div>
              <button className="flex-1 bg-[#FF9800] text-white border-none rounded-xl py-2.5 px-3 text-[13px] sm:text-sm font-medium cursor-pointer flex items-center justify-center gap-1.5 hover:bg-[#E68A00] transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>
                Commander · {(placeholderProducts[selectedOffer].price * quantity).toLocaleString('fr-FR')} FCFA
              </button>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-1.5 mt-1">
              <div className="bg-white border border-[#3E2723]/10 rounded-lg p-1.5 flex flex-col items-center gap-1 justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF9800" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sm:w-5 sm:h-5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <div className="text-[10px] sm:text-[11px] font-medium text-[#3E2723] text-center leading-[1.2]">Paiement à la livraison</div>
              </div>
              <div className="bg-white border border-[#3E2723]/10 rounded-lg p-1.5 flex flex-col items-center gap-1 justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF9800" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sm:w-5 sm:h-5"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                <div className="text-[10px] sm:text-[11px] font-medium text-[#3E2723] text-center leading-[1.2]">Livraison 24-72h</div>
              </div>
              <div className="bg-white border border-[#3E2723]/10 rounded-lg p-1.5 flex flex-col items-center gap-1 justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF9800" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sm:w-5 sm:h-5"><path d="M9 12l2 2 4-4"/><path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9c2.83 0 5.36 1.31 7 3.36"/></svg>
                <div className="text-[10px] sm:text-[11px] font-medium text-[#3E2723] text-center leading-[1.2]">Garantie satisfaction</div>
              </div>
            </div>

          </div>
        </div>

        {/* The Placeholder - EXACT as requested - adding mt-4 pb-0  */}
        <div className="mt-4 sm:mt-6 mb-4 border-[1.5px] border-dashed border-[#3E2723]/20 rounded-[14px] py-6 px-3.5 text-center bg-[#3E2723]/[0.02]">
          <div className="text-xs sm:text-sm font-medium text-[#3E2723]/70 tracking-wide">↓ Section description & landing page</div>
          <div className="text-[11px] sm:text-xs text-[#3E2723]/50 mt-1">Réservé · à construire séparément</div>
        </div>

      </div>
    </div>
  );
}
