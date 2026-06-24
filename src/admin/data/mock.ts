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
  /** Full delivery address (street/quartier) — the city is `market`. */
  address?: string;
  total: number;
  items: {
    name: string; image: string; qty: number; color?: string; size?: string; offer?: string;
    /** Carrier/COD product reference (SKU), seller account ("store"), source
     *  product id and per-unit price — persisted so exports carry full lines.
     *  `address` mirrors the order's full delivery address (the RPC returns the
     *  items jsonb, so this rides through without a schema change). */
    sku?: string; productId?: string; unitPrice?: number; seller?: string; carrier?: string; address?: string;
  }[];
  /** Admin workspace owner (ismail/simo/younes) — drives which seller sees the order. */
  owner?: string;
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

export const MOCK_PRODUCTS: AdminProduct[] = [];

export const MOCK_ORDERS: AdminOrder[] = [];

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

export const MOCK_CUSTOMERS: AdminCustomer[] = [];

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
  { label: 'kpi.visitors', value: '0', change: 0, accent: '#FF9800', trend: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { label: 'kpi.orders', value: '0', change: 0, accent: '#10B981', trend: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { label: 'kpi.revenue', value: '0 FCFA', change: 0, accent: '#6366F1', trend: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { label: 'kpi.conversion', value: '0%', change: 0, accent: '#F59E0B', trend: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { label: 'kpi.basket', value: '0 FCFA', change: 0, accent: '#EC4899', trend: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { label: 'kpi.newCustomers', value: '0', change: 0, accent: '#06B6D4', trend: [0,0,0,0,0,0,0,0,0,0,0,0] },
];
