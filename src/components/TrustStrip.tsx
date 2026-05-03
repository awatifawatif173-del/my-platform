import { CircleCheckBig, Truck, HeartHandshake, ShieldCheck } from 'lucide-react';

export function TrustStrip() {
  const trustItems = [
    { icon: CircleCheckBig, title: "Paiement à la livraison", desc: "Aucun paiement en ligne" },
    { icon: Truck, title: "Livraison 3-7 jours", desc: "Abidjan et intérieur" },
    { icon: HeartHandshake, title: "Garantie 30 jours", desc: "Remboursement complet" },
    { icon: ShieldCheck, title: "Produits Certifiés", desc: "100% Authentiques" }
  ];

  return (
    <div className="bg-foreground text-white py-4 sm:py-6 relative z-10 border-b-4 border-secondary">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {trustItems.map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className="flex items-center gap-3 sm:gap-4 min-w-0">
                <div className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-secondary/15 ring-1 ring-secondary/40 flex items-center justify-center">
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-secondary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-extrabold leading-tight truncate">{item.title}</p>
                  <p className="text-[11px] sm:text-xs text-white/70 leading-tight mt-0.5 truncate">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
