/**
 * Seller accounts for the product "Compte Vendeur" selector. `id` is the value
 * stored on the product and forwarded in the order payload sent to the Google
 * Sheets Web App (so each order can be routed to the right Codinafrica account).
 *
 * We currently run two Codinafrica accounts: the primary ("us") and "hamza".
 */
export interface Seller {
  id: string;
  label: string;
  emoji: string;
}

/** Default seller for any product that hasn't picked one (primary account). */
export const DEFAULT_SELLER = 'us';

export const SELLERS: Seller[] = [
  { id: 'us', label: 'Us (principal)', emoji: '🏠' },
  { id: 'hamza', label: 'Hamza', emoji: '🧑‍💼' },
];
