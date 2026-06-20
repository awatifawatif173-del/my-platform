/**
 * Shipping/COD carrier registry — the single source of truth for every native
 * fulfillment integration shown in the Apps hub and used by the order sync.
 *
 * Pure data (no browser/Node APIs) so it can be imported by BOTH the admin UI
 * and the /api/cod-sync serverless function.
 *
 * Two API shapes cover almost everything:
 *   • 'apicreate' — the `…/api/orders/apicreate?key=&secret=&source=SHEET` family
 *     (COD in Africa, CodPay, ShipCOD, Boxleo, ML Ship Africa). Same JSON body.
 *   • 'codzos'    — CodZoss: POST /api/v1/orders-create, api_token in the body.
 * 'unknown' means the endpoint/payload isn't documented yet (Avolship) — its
 * credentials can be stored, but the sync skips it until the spec is wired.
 */
export type CarrierKind = 'apicreate' | 'codzos' | 'unknown';

export interface CarrierProvider {
  /** Stable slug = app_slug stored in apps_integrations + product.carrier. */
  slug: string;
  name: string;
  color: string;
  icon: string;
  kind: CarrierKind;
  /** Order-create endpoint. */
  endpoint: string;
  /** apicreate: also append &country=XX (some carriers require it). */
  countryInQuery?: boolean;
  /** Some providers authenticate with a single token (no separate secret). */
  needsSecret: boolean;
  /** True when this carrier has per-seller accounts (Us + Hamza). Only COD in
   *  Africa and CodPay do; the others are single-account. */
  multiSeller?: boolean;
  /** A country the carrier operates in — used by the "Test" button. */
  testCountry?: string;
  /** Short hint shown on the config page. */
  hint?: string;
  /** Non-empty when the integration isn't fully wired yet (e.g. missing docs). */
  todo?: string;
}

export const CARRIERS: CarrierProvider[] = [
  {
    slug: 'cod_in_africa', name: 'COD in Africa', color: '#0EA5E9', icon: '🚚',
    kind: 'apicreate', endpoint: 'https://api.codinafrica.com/api/orders/apicreate',
    countryInQuery: false, needsSecret: true, multiSeller: true, testCountry: 'CI',
    hint: 'Afrique francophone (Gabon, Côte d’Ivoire…).',
  },
  {
    slug: 'ml_ship_africa', name: 'ML Ship Africa', color: '#16A34A', icon: '📦',
    kind: 'apicreate', endpoint: 'https://api.mlshipafrica.app/api/orders/apicreate',
    countryInQuery: false, needsSecret: true, testCountry: 'CI',
    hint: 'Afrique de l’Ouest (CI, MA…).',
  },
  {
    slug: 'codpay', name: 'CodPay', color: '#8B5CF6', icon: '💳',
    kind: 'apicreate', endpoint: 'https://api.codpay.net/api/orders/apicreate',
    countryInQuery: true, needsSecret: true, multiSeller: true, testCountry: 'UG',
    hint: 'Afrique de l’Est (UG, TZ).',
  },
  {
    slug: 'shipcod', name: 'ShipCOD', color: '#F59E0B', icon: '🚛',
    kind: 'apicreate', endpoint: 'https://api.shipcod.delivery/api/orders/apicreate',
    countryInQuery: true, needsSecret: true, testCountry: 'KE',
    hint: 'Afrique de l’Est (KE, TZ, UG).',
  },
  {
    slug: 'boxleo', name: 'Boxleo', color: '#EF4444', icon: '📮',
    kind: 'apicreate', endpoint: 'https://boxleo-backend-nml82.ondigitalocean.app/api/orders/apicreate',
    countryInQuery: true, needsSecret: true, testCountry: 'KE',
    hint: 'Afrique de l’Est (KE, TZ, UG, ZW, ZM).',
  },
  {
    slug: 'codzos', name: 'CodZoss', color: '#14B8A6', icon: '🛵',
    kind: 'codzos', endpoint: 'https://codzoss.app/api/v1/orders-create',
    needsSecret: false, testCountry: 'TZ',
    hint: 'Token unique (api_token). Afrique de l’Est (TZ…).',
  },
  {
    slug: 'avolship', name: 'Avolship', color: '#6366F1', icon: '✈️',
    kind: 'unknown', endpoint: '', needsSecret: true,
    hint: 'Clés enregistrées — endpoint API à confirmer.',
    todo: 'Avolship: order-create endpoint + payload not documented yet.',
  },
];

export function getCarrier(slug: string | undefined | null): CarrierProvider | undefined {
  if (!slug) return undefined;
  return CARRIERS.find((c) => c.slug === slug);
}

/** The default carrier used when a product hasn't picked one (back-compat). */
export const DEFAULT_CARRIER = 'cod_in_africa';
