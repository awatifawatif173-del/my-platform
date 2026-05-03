const faqs = [
  {
    question: "Le paiement à la livraison est-il disponible ?",
    answer: "Oui ! Le paiement à la livraison est disponible dans toutes nos zones de livraison. Vous payez uniquement quand vous recevez et vérifiez votre colis. Zéro risque, zéro avance."
  },
  {
    question: "Combien de temps prend la livraison ?",
    answer: "La livraison prend généralement 2 à 5 jours ouvrables selon votre localité. Vous recevez un numéro de suivi dès l'expédition de votre commande."
  },
  {
    question: "Quelle est la garantie de remboursement ?",
    answer: "Nous offrons une garantie satisfait ou remboursé de 30 jours complets. Si vous n'êtes pas satisfait pour quelque raison que ce soit, contactez-nous et nous remboursons intégralement, sans questions posées."
  },
  {
    question: "Les produits sont-ils authentiques ?",
    answer: "Absolument. Chaque produit vendu sur Cauri SHOP est soigneusement sélectionné, testé et certifié authentique avant d'être mis en vente. Nous ne vendons que de la qualité premium."
  },
  {
    question: "Comment passer une commande ?",
    answer: "Il suffit de choisir votre produit, cliquer sur 'Commander maintenant', remplir le formulaire avec vos informations de livraison, et confirmer. Notre équipe vous contactera sous 24h pour confirmer votre commande."
  },
];

export function FaqSection() {
  return (
    <section className="py-16 sm:py-20 bg-cauri-cream">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">

        <div className="text-center mb-10">
          <span className="text-secondary text-sm font-bold uppercase tracking-widest">
            FAQ
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-2">
            Questions Fréquentes
          </h2>
        </div>

        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-border divide-y divide-border overflow-hidden shadow-sm">
          {faqs.map((faq, index) => (
            <details key={index} className="group p-5 sm:p-6 [&_summary::-webkit-details-marker]:hidden">
              <summary className="cursor-pointer flex items-center justify-between gap-4 select-none">
                <h3 className="font-extrabold text-foreground text-base sm:text-lg leading-snug">
                  {faq.question}
                </h3>
                <span
                  className="shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg font-bold transition-transform group-open:rotate-45"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm sm:text-base text-muted leading-relaxed">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>

      </div>
    </section>
  );
}
