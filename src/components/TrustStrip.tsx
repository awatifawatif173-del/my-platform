import { CircleCheckBig, Truck, HeartHandshake, ShieldCheck } from 'lucide-react';

export function TrustStrip() {
  const trustItems = [
    { icon: CircleCheckBig, title: "Paiement à la livraison", desc: "Zéro avance" },
    { icon: Truck, title: "Livraison en 24h", desc: "Dans toute la ville" },
    { icon: HeartHandshake, title: "Garantie 30 jours", desc: "Satisfait ou remboursé" },
    { icon: ShieldCheck, title: "Certifiés", desc: "100% Authentiques" }
  ];

  const repeatedItems = [...trustItems, ...trustItems, ...trustItems];

  return (
    <div className="bg-foreground text-white py-2.5 sm:py-4 relative z-10 border-b-2 sm:border-b-4 border-secondary overflow-hidden flex">
      {/* 2 lists to loop seamlessly */}
      <div className="flex shrink-0 animate-marquee">
        {repeatedItems.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="flex items-center gap-2 sm:gap-4 shrink-0 px-4 sm:px-8">
              <div className="shrink-0 w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-secondary/15 ring-1 ring-secondary/40 flex items-center justify-center">
                <Icon className="w-4 h-4 sm:w-6 sm:h-6 text-secondary" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-base font-extrabold leading-tight tracking-tight whitespace-nowrap">{item.title}</p>
                <p className="text-[9px] sm:text-xs text-white/70 leading-tight mt-0.5 whitespace-nowrap">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex shrink-0 animate-marquee">
        {repeatedItems.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={`dup-${i}`} className="flex items-center gap-2 sm:gap-4 shrink-0 px-4 sm:px-8">
              <div className="shrink-0 w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-secondary/15 ring-1 ring-secondary/40 flex items-center justify-center">
                <Icon className="w-4 h-4 sm:w-6 sm:h-6 text-secondary" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-base font-extrabold leading-tight tracking-tight whitespace-nowrap">{item.title}</p>
                <p className="text-[9px] sm:text-xs text-white/70 leading-tight mt-0.5 whitespace-nowrap">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
