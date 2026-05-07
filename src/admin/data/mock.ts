// Mock data for admin prototype. Replace with real API later.

export interface AdminProduct {
  id: string;
  name: string;
  image: string;
  price: number;
  status: 'active' | 'draft' | 'archived';
  sales: number;
  views: number;
  type: 'physical' | 'digital';
}

export interface AdminOrder {
  id: string;
  date: string; // ISO
  status: OrderStatus;
  paymentStatus: 'unpaid' | 'paid';
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  market: string;
  total: number;
  items: { name: string; image: string; qty: number }[];
}

export type OrderStatus =
  | 'abandoned'
  | 'pending'
  | 'confirmed'
  | 'prepared'
  | 'shipped'
  | 'delivered'
  | 'done'
  | 'out_of_stock'
  | 'not_reached'
  | 'cancelled'
  | 'rejected'
  | 'return_request'
  | 'on_return';

export const ORDER_STATUSES: { code: OrderStatus; label: string; color: string }[] = [
  { code: 'abandoned', label: 'Abandonnée', color: '#9CA3AF' },
  { code: 'pending', label: 'En attente', color: '#F59E0B' },
  { code: 'confirmed', label: 'Confirmée', color: '#3B82F6' },
  { code: 'prepared', label: 'Préparée', color: '#8B5CF6' },
  { code: 'shipped', label: 'Expédiée', color: '#06B6D4' },
  { code: 'delivered', label: 'Livrée', color: '#10B981' },
  { code: 'done', label: 'Terminée', color: '#16A34A' },
  { code: 'out_of_stock', label: 'Rupture', color: '#DC2626' },
  { code: 'not_reached', label: 'Injoignable', color: '#F97316' },
  { code: 'cancelled', label: 'Annulée', color: '#6B7280' },
  { code: 'rejected', label: 'Refusée', color: '#EF4444' },
  { code: 'return_request', label: 'Demande retour', color: '#A855F7' },
  { code: 'on_return', label: 'En retour', color: '#EC4899' },
];

export const MOCK_PRODUCTS: AdminProduct[] = [
  { id: 'p1', name: 'Pack Éclat Premium', image: 'https://images.unsplash.com/photo-1608222351212-18fe0ec7b13b?auto=format&fit=crop&w=200&q=80', price: 25000, status: 'active', sales: 142, views: 3820, type: 'physical' },
  { id: 'p2', name: 'Smartwatch Ultra X', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=200&q=80', price: 24900, status: 'active', sales: 98, views: 2410, type: 'physical' },
  { id: 'p3', name: 'Casque ProSound Elite', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=200&q=80', price: 18500, status: 'active', sales: 76, views: 1920, type: 'physical' },
  { id: 'p4', name: 'Portefeuille Cuir Royal', image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=200&q=80', price: 8900, status: 'draft', sales: 0, views: 145, type: 'physical' },
  { id: 'p5', name: 'Parfum Oud Noir Royal', image: 'https://images.unsplash.com/photo-1541643600914-78b084683702?auto=format&fit=crop&w=200&q=80', price: 15900, status: 'active', sales: 211, views: 5104, type: 'physical' },
  { id: 'p6', name: 'Lunettes Soleil Prestige', image: 'https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=200&q=80', price: 12500, status: 'active', sales: 64, views: 1430, type: 'physical' },
  { id: 'p7', name: 'Brosse Nettoyage Pro', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=200&q=80', price: 6900, status: 'archived', sales: 12, views: 380, type: 'physical' },
];

const FIRST_NAMES = ['Aïcha', 'Mohamed', 'Fatima', 'Youssef', 'Sara', 'Omar', 'Khadija', 'Hamza', 'Imane', 'Anas', 'Salma', 'Karim'];
const LAST_NAMES = ['Diallo', 'Bensalem', 'El Khalfi', 'Touré', 'Amrani', 'Benkirane', 'Tazi', 'Berrada', 'Fassi', 'Naciri'];
const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir', 'Oujda', 'Tétouan'];

function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

export const MOCK_ORDERS: AdminOrder[] = Array.from({ length: 42 }).map((_, i) => {
  const product = rand(MOCK_PRODUCTS);
  const status = rand(ORDER_STATUSES).code;
  const fn = rand(FIRST_NAMES);
  const ln = rand(LAST_NAMES);
  const date = new Date(Date.now() - i * 1000 * 60 * 60 * (Math.random() * 24));
  const qty = 1 + Math.floor(Math.random() * 3);
  return {
    id: `CAURI-${(100000 + i).toString(36).toUpperCase()}`,
    date: date.toISOString(),
    status,
    paymentStatus: 'unpaid' as const,
    customerName: `${fn} ${ln}`,
    customerPhone: `+212 6${Math.floor(10000000 + Math.random() * 89999999)}`,
    customerEmail: `${fn.toLowerCase()}.${ln.toLowerCase().replace(/\s/g, '')}@email.com`,
    market: rand(CITIES),
    total: product.price * qty,
    items: [{ name: product.name, image: product.image, qty }],
  };
});

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  totalOrders: number;
  totalSpent: number;
  lastOrder: string;
}

export const MOCK_CUSTOMERS: AdminCustomer[] = Array.from({ length: 24 }).map((_, i) => {
  const fn = rand(FIRST_NAMES);
  const ln = rand(LAST_NAMES);
  return {
    id: `CUS-${1000 + i}`,
    name: `${fn} ${ln}`,
    email: `${fn.toLowerCase()}.${ln.toLowerCase()}@email.com`,
    phone: `+212 6${Math.floor(10000000 + Math.random() * 89999999)}`,
    city: rand(CITIES),
    totalOrders: 1 + Math.floor(Math.random() * 12),
    totalSpent: 5000 + Math.floor(Math.random() * 200000),
    lastOrder: new Date(Date.now() - i * 86400000 * Math.random() * 30).toISOString(),
  };
});

export interface AdminApp {
  id: string;
  name: string;
  category: 'pixels' | 'analytics' | 'productivity' | 'shipping' | 'messaging' | 'tools';
  description: string;
  icon: string; // emoji or lucide name
  color: string;
  connected: boolean;
}

export const MOCK_APPS: AdminApp[] = [
  { id: 'meta-pixel', name: 'Meta Pixel', category: 'pixels', description: 'Suivi des conversions Facebook & Instagram.', icon: '📘', color: '#1877F2', connected: true },
  { id: 'meta-capi', name: 'Meta Conversions API', category: 'pixels', description: 'Envoi serveur-à-serveur pour iOS 14+.', icon: '🔄', color: '#1877F2', connected: false },
  { id: 'tiktok-pixel', name: 'TikTok Pixel', category: 'pixels', description: 'Pixel TikTok Ads pour le retargeting.', icon: '🎵', color: '#000000', connected: true },
  { id: 'tiktok-capi', name: 'TikTok Events API', category: 'pixels', description: 'Conversions API côté serveur.', icon: '⚡', color: '#FE2C55', connected: false },
  { id: 'snapchat', name: 'Snapchat Pixel', category: 'pixels', description: 'Suivi Snapchat Ads.', icon: '👻', color: '#FFFC00', connected: false },
  { id: 'google-ads', name: 'Google Ads', category: 'pixels', description: 'Conversions & remarketing Google.', icon: '🎯', color: '#4285F4', connected: true },
  { id: 'google-sheets', name: 'Google Sheets', category: 'productivity', description: 'Export automatique des commandes.', icon: '📊', color: '#0F9D58', connected: false },
  { id: 'whatsapp', name: 'WhatsApp Business API', category: 'messaging', description: 'Confirmations & notifications WhatsApp.', icon: '💬', color: '#25D366', connected: true },
  { id: 'vpn', name: 'Virtual VPN', category: 'tools', description: 'Liens VPN pour vérifier les pages produits.', icon: '🔐', color: '#6366F1', connected: false },
  { id: 'shipping-amana', name: 'Amana Express', category: 'shipping', description: 'Création automatique des bordereaux Amana.', icon: '🚚', color: '#EF4444', connected: false },
  { id: 'shipping-chronopost', name: 'Chronopost', category: 'shipping', description: 'Étiquettes & suivi Chronopost MA.', icon: '📦', color: '#FFCC00', connected: false },
  { id: 'shipping-dhl', name: 'DHL Express', category: 'shipping', description: 'Livraison internationale DHL.', icon: '✈️', color: '#D40511', connected: false },
];

export interface DashboardKPI {
  label: string;
  value: string;
  change: number; // percent
  trend: number[]; // sparkline
  accent: string;
}

export const KPI_DATA: DashboardKPI[] = [
  { label: 'Visiteurs', value: '12 482', change: 18.3, accent: '#FF9800', trend: [10, 14, 12, 18, 15, 22, 26, 24, 28, 32, 30, 38] },
  { label: 'Commandes', value: '847', change: 24.1, accent: '#10B981', trend: [4, 6, 5, 8, 7, 10, 12, 11, 13, 16, 15, 18] },
  { label: 'Chiffre d\'affaires', value: '2 412 800 FCFA', change: 31.2, accent: '#6366F1', trend: [20, 24, 22, 28, 26, 34, 38, 36, 42, 48, 46, 56] },
  { label: 'Taux de conversion', value: '6.78%', change: 4.7, accent: '#F59E0B', trend: [5, 6, 5.5, 6.2, 6.4, 6.5, 6.7, 6.8, 6.6, 6.7, 6.78, 6.78] },
  { label: 'Panier moyen', value: '28 490 FCFA', change: 5.4, accent: '#EC4899', trend: [25, 26, 27, 28, 27.5, 28.5, 28, 28.5, 29, 28.4, 28.49, 28.49] },
  { label: 'Nouveaux clients', value: '312', change: 12.8, accent: '#06B6D4', trend: [12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 31, 31] },
];
