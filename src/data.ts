import { Product } from './components/ProductCard';

export const productsList: Product[] = [
  {
    id: "pack-premium-cauri",
    name: "Pack Éclat Premium",
    subtitle: "Soin complet au Karité pur et Baobab Bio",
    price: 25000,
    originalPrice: 38000,
    image: "https://images.unsplash.com/photo-1608222351212-18fe0ec7b13b?auto=format&fit=crop&w=600&q=80",
    badge: "🌟 Coup de Cœur",
    rating: 4.9,
    reviewCount: 247,
  },
  {
    id: "p1",
    name: "Smartwatch Ultra X",
    subtitle: "Montre connectée haut de gamme avec suivi santé",
    price: 24900,
    originalPrice: 39900,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
    badge: "🔥 Best-seller",
    rating: 4.9,
    reviewCount: 342,
  },
  {
    id: "p2",
    name: "Casque ProSound Elite",
    subtitle: "Réduction de bruit active, 30h autonomie",
    price: 18500,
    originalPrice: 32000,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
    badge: "Populaire",
    rating: 4.8,
    reviewCount: 218,
  },
  {
    id: "p3",
    name: "Portefeuille Cuir Royal",
    subtitle: "Cuir véritable tannage naturel, Anti-RFID",
    price: 8900,
    originalPrice: 15000,
    image: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=600&q=80",
    badge: "Premium",
    rating: 4.7,
    reviewCount: 156,
  },
  {
    id: "p4",
    name: "Parfum Oud Noir Royal",
    subtitle: "Sillage légendaire, Notes boisées et ambrées",
    price: 15900,
    originalPrice: 28000,
    image: "https://images.unsplash.com/photo-1541643600914-78b084683702?auto=format&fit=crop&w=600&q=80",
    badge: "Exclusif",
    rating: 4.9,
    reviewCount: 411,
  },
  {
    id: "p5",
    name: "Lunettes Soleil Prestige",
    subtitle: "Protection UV400, Monture titane ultra-légère",
    price: 12500,
    originalPrice: 22000,
    image: "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=600&q=80",
    badge: "Nouveau",
    rating: 4.8,
    reviewCount: 203,
  },
  {
    id: "p6",
    name: "Brosse Nettoyage Pro",
    subtitle: "Technologie de nettoyage par vibration 4800 RPM",
    price: 6900,
    originalPrice: 12000,
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=600&q=80",
    rating: 4.6,
    reviewCount: 89,
  }
];

export const reviewsList = [
  {
    rating: 5,
    text: "J'avais peur de commander en ligne, mais avec le paiement à la livraison j'ai sauté le pas. Le produit est exactement comme décrit, livré en 2 jours. Je recommande !",
    name: "A. Koné",
    city: "Abidjan"
  },
  {
    rating: 5,
    text: "Service client excellent, produit de qualité premium. J'ai commandé plusieurs fois et je suis toujours satisfait. Cauri SHOP c'est la référence !",
    name: "M. Diallo",
    city: "Dakar"
  },
  {
    rating: 5,
    text: "Enfin une boutique en ligne sérieuse ! Emballage soigné, livraison rapide, et le produit dépasse mes attentes. Zéro risque comme ils le disent !",
    name: "F. Ouédraogo",
    city: "Ouagadougou"
  }
];
