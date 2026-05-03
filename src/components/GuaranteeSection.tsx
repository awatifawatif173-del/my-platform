import { HeartHandshake, Phone, PackageCheck } from 'lucide-react';

export function GuaranteeSection() {
  const returnSteps = [
    { icon: Phone, title: "Contactez-nous", desc: "Dans les 30 jours, via WhatsApp ou téléphone." },
    { icon: PackageCheck, title: "Renvoyez le produit", desc: "On organise la collecte avec notre livreur." },
    { icon: HeartHandshake, title: "Remboursement complet", desc: "Sous 3-5 jours, sans discussion." }
  ];

  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto bg-surface-rose rounded-[2rem] sm:rounded-[3rem] border-2 border-secondary/40 shadow-2xl p-6 sm:p-10 lg:p-14 relative overflow-hidden">
          
          <div className="text-center mb-10 max-w-xl mx-auto relative z-10">
            <span className="inline-flex items-center gap-2 bg-success/15 text-success text-[10px] sm:text-xs font-extrabold px-3 py-1.5 rounded-full mb-5 uppercase tracking-wider">
              <HeartHandshake className="w-4 h-4" /> Zéro Risque
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-foreground mb-4">
              30 Jours — ou remboursé.<br />
              <span className="text-primary italic">Sans question.</span>
            </h2>
            <p className="text-muted text-sm sm:text-base font-medium leading-relaxed">
              Essayez pendant 30 jours. Si vous n'êtes pas entièrement satisfait, contactez-nous et nous vous remboursons intégralement. C'est notre engagement envers vous.
            </p>
          </div>
          
          {/* 3 étapes de retour */}
          <div className="grid sm:grid-cols-3 gap-3 sm:gap-4 relative z-10">
            {returnSteps.map((step, i) => {
              const Icon = step.icon;
              return (
                <div key={i} className="bg-white rounded-[1.5rem] p-4 sm:p-5 border border-border flex sm:flex-col items-center sm:text-center gap-4 sm:gap-3 shadow-sm hover:shadow-md transition-shadow">
                  <div className="shrink-0 w-12 h-12 rounded-xl bg-primary text-secondary ring-2 ring-secondary/20 flex items-center justify-center">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-foreground mb-1">{step.title}</p>
                    <p className="text-[11px] sm:text-xs text-muted font-medium">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Décorations */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-secondary/5 rounded-full blur-3xl pointer-events-none" />
        </div>
      </div>
    </section>
  );
}
