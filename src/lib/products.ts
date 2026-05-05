export interface Product {
  id: string;
  slug: string;
  sku: string;
  nameFr: string;
  ritualName: string;
  shortBenefit: string;
  category: string;
  heroImage: string;
  painImage: string;
  ingredientsImage: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroCta: string;
  reviewCount: number;
  urgencyLine: string;
  africanStat: {
    number: string;
    label: string;
    source: string;
  };
  expertQuote: {
    quote: string;
    title: string;
    subtitle: string;
  };
  keyFacts: {
    value: string;
    label: string;
  }[];
  painSolutionPairs: { pain: string; solution: string }[];
  ingredients: { name: string; dose: string; role: string; feel: string }[];
  certifications: { label: string; sub: string; gradient: string; textColor: string }[];
  stats: { number: string; label: string }[];
  competitors: { name: string; cost: string; cons: string[] }[];
  cauriWinningRow: string[];
  timeline: { label: string; desc: string }[];
  howToUse: { title: string; desc: string }[];
  testimonials: { text: string; name: string; city: string; age: string }[];
  faqs: { q: string; a: string }[];
  shippingFaqs: { q: string; a: string }[];
  crossSells: string[];
  offers: {
    id: string;
    name: string;
    desc: string;
    price: number;
    originalPrice: number;
    savings: number;
    badge?: string;
  }[];
}

export const products: Product[] = [
  {
    id: "cauri_premium_pack",
    slug: "pack-premium-cauri",
    sku: "CAURI_PREM_01",
    nameFr: "Pack Éclat Premium",
    ritualName: "L'Excellence Africaine · Cauri SHOP",
    shortBenefit: "Soin complet pour une peau radieuse et rajeunie",
    category: "premium",
    heroImage: "https://images.unsplash.com/photo-1608222351212-18fe0ec7b13b?auto=format&fit=crop&w=800&q=80",
    painImage: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=800&q=80",
    ingredientsImage: "https://images.unsplash.com/photo-1615397323753-48970e70b3b4?auto=format&fit=crop&w=800&q=80",
    heroHeadline: "Le Vrai Premium, Livré Chez Vous",
    heroSubheadline: "Une formule exclusive au beurre de Karité pur, certifiée et testée. Payez uniquement à la livraison.",
    heroCta: "Commander Maintenant",
    reviewCount: 247,
    urgencyLine: "🔥 Plus de 50 commandes passées cette semaine",
    africanStat: {
      number: "73%",
      label: "des acheteurs en ligne se sont fait avoir par de faux produits cosmétiques",
      source: "Étude E-commerce Afrique 2024"
    },
    expertQuote: {
      quote: "Ce soin est une révolution. L'authenticité des ingrédients et la transparence totale de Cauri SHOP redonnent enfin confiance aux consommateurs.",
      title: "Dr. Aminata Touré",
      subtitle: "Dermatologue Certifiée"
    },
    keyFacts: [
      { value: "100%", label: "Naturel" },
      { value: "0", label: "Produit Toxique" },
      { value: "+45%", label: "Hydratation" },
      { value: "✓", label: "Paiement à la livraison" }
    ],
    painSolutionPairs: [
      {
        pain: "« J'ai commandé en ligne et reçu un faux produit de mauvaise qualité. »",
        solution: "Cauri SHOP certifie 100% de ses produits. Vous vérifiez le colis avant de payer."
      },
      {
        pain: "« Je déteste payer à l'avance sans savoir si je serai livré. »",
        solution: "Avec nous, zéro avance. Vous ne payez que le jour où le livreur vous remet le colis en main propre."
      },
      {
        pain: "« Les produits achetés au marché m'ont abîmé la peau. »",
        solution: "Notre pack est testé dermatologiquement et certifié par des laboratoires indépendants."
      },
      {
        pain: "« Le service client des autres sites ne répond jamais en cas de problème. »",
        solution: "Notre équipe locale vous répond sur WhatsApp en moins de 15 minutes, 6j/7."
      }
    ],
    ingredients: [
      {
        name: "Karité Pur Non-Raffiné",
        dose: "Concentration Maximale",
        role: "Nourrit intensément et répare la barrière cutanée. Récolté de manière éco-responsable.",
        feel: "Une peau douce, hydratée et protégée toute la journée."
      },
      {
        name: "Huile de Baobab Bio",
        dose: "Enrichi en Vitamine C",
        role: "Riche en antioxydants, elle prévient le vieillissement cutané et redonne de l'éclat.",
        feel: "Un teint lumineux et une texture de peau unifiée."
      }
    ],
    certifications: [
      { label: "Qualité", sub: "Garantie Premium", gradient: "from-success/15 to-success/5", textColor: "text-success" },
      { label: "Paiement", sub: "À la livraison uniquement", gradient: "from-primary/15 to-primary/5", textColor: "text-primary" },
      { label: "100%", sub: "Authentique certifié", gradient: "from-secondary/20 to-secondary/5", textColor: "text-secondary-foreground" },
      { label: "30 Jours", sub: "Garantie remboursement", gradient: "from-foreground/10 to-foreground/5", textColor: "text-foreground" }
    ],
    stats: [
      { number: "500+", label: "Clients satisfaits" },
      { number: "4.8★", label: "Note moyenne" },
      { number: "98%", label: "Livraisons réussies" },
      { number: "30j", label: "Garantie remboursement" }
    ],
    competitors: [
      {
        name: "Marchés traditionnels non fiables",
        cost: "Aucune garantie",
        cons: ["Produits non authentiques", "Aucun service client", "Pas de retour possible", "Qualité aléatoire"]
      },
      {
        name: "Plateformes e-commerce non vérifiées",
        cost: "Prix variable",
        cons: ["Vendeurs anonymes", "Livraison incertaine", "Faux avis", "Paiement en ligne risqué"]
      },
      {
        name: "Importations personnelles",
        cost: "Frais de douane",
        cons: ["Procédure complexe", "Délais longs", "Risque de saisie", "Coût élevé total"]
      }
    ],
    cauriWinningRow: [
      "Paiement uniquement à la livraison",
      "Produits 100% authentiques certifiés",
      "Service client en français",
      "Garantie 30 jours — Zéro Risque"
    ],
    timeline: [
      {
        label: "Commande passée",
        desc: "Tu passes commande en 2 minutes — sans paiement en ligne. Tu rentres juste ton nom et ton numéro."
      },
      {
        label: "Confirmation",
        desc: "Notre équipe te rappelle dans les 24h pour confirmer ta commande et ton adresse. Service 100% en français."
      },
      {
        label: "Livraison & Paiement",
        desc: "Tu reçois ton colis sous 3-7 jours. Tu paies cash au livreur, seulement quand tu tiens le produit dans tes mains."
      }
    ],
    howToUse: [
      { title: "Étape 1", desc: "Nettoyez votre visage avec l'eau tiède." },
      { title: "Étape 2", desc: "Appliquez le sérum de la base vers le haut du visage." },
      { title: "Étape 3", desc: "Massez délicatement jusqu'à absorption complète." },
      { title: "Résultat", desc: "Votre peau est instantanément plus lisse et lumineuse." }
    ],
    testimonials: [
      {
        text: "J'hésitais vraiment à commander des cosmétiques sur internet après une mauvaise expérience. Le fait de pouvoir payer à la livraison m'a rassurée. Le pack est arrivé bien emballé et la qualité est exceptionnelle. C'est ma deuxième commande !",
        name: "Aïcha Diallo",
        city: "Cliente Vérifiée",
        age: "28 ans"
      },
      {
        text: "Le service client m'a appelée pour confirmer, très professionnels. Le produit correspond exactement à la description et je vois déjà les résultats sur ma peau.",
        name: "Fatou Diop",
        city: "Cliente Vérifiée",
        age: "35 ans"
      },
      {
        text: "Enfin des produits premium livrés rapidement avec zéro prise de tête pour le paiement. J'ai recommandé Cauri SHOP à toute ma famille.",
        name: "Marie K.",
        city: "Cliente Vérifiée",
        age: "42 ans"
      }
    ],
    faqs: [
      {
        q: "C'est quoi exactement Cauri SHOP ?",
        a: "Cauri SHOP est une boutique e-commerce premium dédiée aux consommateurs africains francophones. On sélectionne les meilleurs produits, on certifie leur authenticité, et on te les livre avec paiement à la réception — zéro risque financier pour toi."
      },
      {
        q: "Pourquoi 'Paiement à la livraison' ?",
        a: "Parce qu'on sait que la confiance se mérite. Avec nous, tu ne paies jamais à l'avance. Le livreur arrive, tu vérifies ton colis, tu es satisfait — alors tu paies. C'est notre promesse."
      },
      {
        q: "Et si je ne suis pas satisfait ?",
        a: "Garantie 30 jours complète. Tu nous contactes, on organise la récupération, on te rembourse intégralement. Sans question, sans complication."
      },
      {
        q: "Vous livrez dans quelle région ?",
        a: "Nous livrons partout sur le continent ! Notre réseau logistique couvre les grandes villes ainsi que de nombreuses autres zones pour une livraison rapide."
      },
      {
        q: "Les produits sont-ils authentiques ?",
        a: "100%. Chaque produit que nous vendons est soigneusement sélectionné et vérifié. C'est la raison d'être de Cauri SHOP — te donner accès à l'excellence sans l'anxiété."
      }
    ],
    shippingFaqs: [
      {
        q: "Comment se passe la livraison ?",
        a: "On travaille avec des partenaires de livraison fiables. Tu reçois un SMS/WhatsApp avec ton numéro de suivi. Le livreur te contacte avant de venir."
      },
      {
        q: "Puis-je changer mon adresse après commande ?",
        a: "Oui ! Appelle-nous ou écris sur WhatsApp dès que possible. Tant que le colis n'est pas expédié, on peut modifier l'adresse."
      },
      {
        q: "Que se passe-t-il si je refuse le colis ?",
        a: "Aucun problème. Tu n'as rien à payer. Le livreur repart avec le colis, aucun frais pour toi."
      },
      {
        q: "Y a-t-il des frais de livraison ?",
        a: "La livraison standard est fixe à 2 000 XOF, mais elle est offerte pour les packs de 2 ou 3 unités !"
      }
    ],
    crossSells: ["pack-premium-cauri"],
    offers: [
      {
        id: "1_unit",
        name: "1 Unité",
        desc: "Découverte · 1 mois",
        price: 15000,
        originalPrice: 19000,
        savings: 4000
      },
      {
        id: "2_units",
        name: "2 Unités",
        desc: "Le plus populaire · 2 mois",
        price: 25000,
        originalPrice: 38000,
        savings: 13000,
        badge: "Le plus choisi"
      },
      {
        id: "3_units",
        name: "3 Unités",
        desc: "Meilleure valeur · 3 mois + cadeau",
        price: 35000,
        originalPrice: 57000,
        savings: 22000,
        badge: "Meilleure économie"
      }
    ]
  }
];
