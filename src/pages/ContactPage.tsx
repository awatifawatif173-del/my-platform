import { MapPin, Phone, Mail } from 'lucide-react';

export function ContactPage() {
  return (
    <div className="bg-background py-8 sm:py-8">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6">
          <span className="text-secondary text-sm font-bold uppercase tracking-widest">
            Contact
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground mt-2">
            Discutons de vos besoins
          </h1>
          <p className="text-muted mt-3 text-sm sm:text-base max-w-xl mx-auto">
            Une question sur un produit ? Besoin d'assistance ? Notre équipe est prête à vous répondre avec le sourire.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 max-w-5xl mx-auto">
          {/* Informations de contact */}
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-6">Nos Coordonnées</h2>
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Phone className="text-primary w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Téléphone / WhatsApp</h3>
                  <p className="text-muted mt-1">+225 00 00 00 00 00</p>
                  <p className="text-xs text-muted mt-1">Lundi–Samedi, 8h–20h</p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Mail className="text-primary w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Email</h3>
                  <p className="text-muted mt-1">contact@caurishop.com</p>
                  <p className="text-xs text-muted mt-1">Réponse sous 24h maximum</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <MapPin className="text-primary w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Siège (Bureaux)</h3>
                  <p className="text-muted mt-1">Plateforme Panafricaine</p>
                  <p className="text-xs text-muted mt-1">Disponible uniquement sur RDV en ligne</p>
                </div>
              </div>
            </div>
            
            <div className="mt-6 p-6 bg-cauri-cream rounded-2xl border border-border">
              <h3 className="font-bold text-foreground mb-2">Notre Promesse</h3>
              <p className="text-sm text-muted">Nous traitons chaque message avec la plus grande attention. Vous faites partie de la famille Cauri.</p>
            </div>
          </div>

          {/* Formulaire */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-border shadow-md">
            <h2 className="text-xl font-bold text-foreground mb-6">Envoyer un message</h2>
            <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); alert('Message envoyé avec succès !'); }}>
              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Nom complet</label>
                <input required type="text" className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" placeholder="Votre nom" />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Numéro de téléphone</label>
                <input required type="tel" className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" placeholder="Ex: +225..." />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Ville</label>
                <input required type="text" className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" placeholder="Votre ville" />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Message</label>
                <textarea required rows={4} className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all resize-none" placeholder="Comment pouvons-nous vous aider ?"></textarea>
              </div>
              <button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3.5 px-4 rounded-xl transition-all hover:scale-[1.02] active:scale-95">
                Envoyer ma demande
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
