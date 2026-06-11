/**
 * Ads campaign template engine — encodes the Cauri Shop Meta campaign template
 * (the Google-Doc "Template Campagne Meta") as data + a prompt builder.
 *
 * Step 1 (this file) is pure, client-side, no network: it captures the per-campaign
 * Brief, merges it with the fixed rules + account defaults, and produces the exact
 * brief/prompt that Step 2 will hand to Claude (which drives Pipeboard MCP to create
 * the campaign in Meta). Keeping the fixed rules here also lets Step 2 cache them as a
 * stable system prompt for token efficiency.
 */
import { countryDisplayName } from '../../lib/worldCountries';

export type Objectif = 'Lead' | 'Sales';
export type FinalAction = 'Draft' | 'LIVE';
export type CTA = 'Order Now' | 'Shop Now';

/** Claude models the merchant can pick to control token spend. Bare labels
 *  (no recommendations) — the merchant chooses. Default = Opus 4.6. */
export interface AdsModelOption { id: string; label: string; }
export const ADS_MODELS: AdsModelOption[] = [
  { id: 'claude-opus-4-8', label: 'Opus 4.8' },
  { id: 'claude-opus-4-7', label: 'Opus 4.7' },
  { id: 'claude-opus-4-6', label: 'Opus 4.6' },
  { id: 'claude-sonnet-4-6', label: 'Sonnet 4.6' },
  { id: 'claude-haiku-4-5', label: 'Haiku 4.5' },
];
export const DEFAULT_ADS_MODEL = 'claude-opus-4-6';

export interface AdSetSpec {
  /** Number of creatives (= ads) inside this ad set. */
  creatives: number;
}

export interface AdsCampaignForm {
  // ── Brief (changes every campaign) ──
  matricule: string;
  productName: string;
  driveLink: string;
  websiteUrl: string;
  displayLink: string;
  objectif: Objectif;
  targetingCountryCode: string; // ISO alpha-2 of the targeted country
  targetingCity: string;        // optional city
  launchDate: string;           // YYYY-MM-DD
  finalAction: FinalAction;
  cta: CTA;

  // ── Creative source (Claude generates the copy from these) ──
  /** Supplier reference link (AliExpress / Alibaba / Amazon / …). */
  productLink: string;
  /** Product images Claude analyses to write copy (URLs). */
  assetImages: string[];
  /** Claude model used by /api/launch-campaign for this campaign. */
  model: string;

  // ── Structure (visual builder) ──
  /** One entry per Ad Set, with its creative (= ad) count. */
  adSets: AdSetSpec[];

  // ── Pipboard selection (raw IDs resolved from friendly names) ──
  /** Selected ad account ID (resolved from the friendly-name dropdown). */
  adAccountId: string;
  /** Friendly name shown in the prompt for context. */
  adAccountName: string;
  /** Selected pixel ID. */
  pixelId: string;
  /** Friendly name shown in the prompt for context. */
  pixelName: string;

  // ── Rare overrides (defaults applied otherwise) ──
  budgetPerAdSet: string;
  adAccount: string;
  pixel: string;
  facebookPage: string;
  note: string;

  // ── Creatives + Ad Copy block (pasted from Claude) ──
  creativesBlock: string;
}

/** Account-level defaults from the template's "Réglages fixes / Défauts du compte". */
export const ADS_DEFAULTS = {
  budgetPerAdSet: '3 USD / jour',
  adAccount: 'GUINEA AD ACC 1 - act_1961078794357909',
  pixel: '480808165080151',
  facebookPage: 'Cauri shop - 1069179179614553',
} as const;

const STORE_BASE =
  ((import.meta as { env?: Record<string, string> }).env?.VITE_APP_URL || 'https://qas.ma').replace(/\/$/, '');

/** Fixed campaign rules — the stable part Claude must always apply (template §4). */
export const FIXED_RULES = `RÈGLES FIXES (toujours appliquer, sauf override explicite dans le Brief) :
• Structure : Nombre d'Ad Sets = nombre de créatives. 1 seul Ad par Ad Set. Nom de l'Ad = nom exact du fichier de la créative.
• Nom de campagne : Matricule + premier mot du pays + Nom du produit (ex : "B123 Côte Ensemble Santoni").
• Budget : ABO uniquement (budget au niveau Ad Set). CBO / Advantage Budget : OFF. Ne pas partager le budget entre ad sets.
• Bid strategy : Highest volume / Lowest cost, sans bid cap.
• Objectif : Lead → event Lead ; Sales → event Purchase.
• Ad Set : Conversion location = Website. Performance goal = Maximum number of conversions. Dynamic Creative = ON. Schedule = 00:00 à la date de lancement.
• Placements : Facebook + Instagram uniquement. Audience Network : OFF. Messenger : OFF.
• Ad : Format single image/video. Multi-advertiser ads : OFF. Optimize creative : ON. Offline events : ON. Aucun bouton "Add button". CTA : Order Now ou Shop Now uniquement.
• Pixel identique (Website + Offline) partout.
• Textes publicitaires : aucun nom de pays, ville, ni monnaie.
• Vérifier avant publication : ABO, Pixel, Page Cauri shop (ID …53), placements FB + IG, Dynamic Creative ON, Offline events ON, CTA valide.`;

/** Build a fresh form for a product, pre-filling what we already know. */
export function emptyAdsForm(p: {
  name?: string;
  sku?: string;
  country?: string;
  seo_slug?: string;
  image?: string;
  images?: string[];
}): AdsCampaignForm {
  // Pre-select the product's own pictures as creative assets.
  const assets = [
    ...(Array.isArray(p.images) ? p.images.filter(Boolean) : []),
    ...(p.image ? [p.image] : []),
  ];
  const uniqueAssets = [...new Set(assets)];
  return {
    matricule: p.sku ?? '',
    productName: p.name ?? '',
    driveLink: '',
    websiteUrl: p.seo_slug ? `${STORE_BASE}/products/${p.seo_slug}` : '',
    displayLink: '',
    objectif: 'Lead',
    targetingCountryCode: p.country ?? '',
    targetingCity: '',
    launchDate: '',
    finalAction: 'Draft',
    cta: 'Order Now',
    productLink: '',
    assetImages: uniqueAssets,
    model: DEFAULT_ADS_MODEL,
    adSets: [{ creatives: 1 }, { creatives: 1 }, { creatives: 1 }],
    adAccountId: '',
    adAccountName: '',
    pixelId: '',
    pixelName: '',
    budgetPerAdSet: ADS_DEFAULTS.budgetPerAdSet,
    adAccount: ADS_DEFAULTS.adAccount,
    pixel: ADS_DEFAULTS.pixel,
    facebookPage: ADS_DEFAULTS.facebookPage,
    note: '',
    creativesBlock: '',
  };
}

/** "Pays / Ville" label for the prompt and UI. */
export function targetingLabel(f: AdsCampaignForm): string {
  const country = f.targetingCountryCode ? countryDisplayName(f.targetingCountryCode) : '';
  const city = f.targetingCity.trim();
  return [country, city].filter(Boolean).join(' / ');
}

/** "B123 Côte Ensemble Santoni" — matricule + first word of the country + product. */
export function campaignName(f: AdsCampaignForm): string {
  const country = f.targetingCountryCode ? countryDisplayName(f.targetingCountryCode) : '';
  const firstCountryWord = country.split(/\s+/)[0] ?? '';
  return [f.matricule, firstCountryWord, f.productName].map((s) => s.trim()).filter(Boolean).join(' ');
}

/** Total ad sets / ads implied by the structure. */
export function structureCounts(f: AdsCampaignForm): { adSets: number; ads: number } {
  return {
    adSets: f.adSets.length,
    ads: f.adSets.reduce((s, a) => s + Math.max(0, a.creatives || 0), 0),
  };
}

function structureText(f: AdsCampaignForm): string {
  const { adSets, ads } = structureCounts(f);
  const lines = f.adSets.map((a, i) => `   - Ad Set ${i + 1} : ${a.creatives} créative(s) / ad(s)`);
  return `Structure : ${adSets} Ad Set(s), ${ads} Ad(s) au total.\n${lines.join('\n')}`;
}

/** Which Brief fields are still missing (drives the pre-send checklist). */
export function missingFields(f: AdsCampaignForm): string[] {
  const miss: string[] = [];
  if (!f.matricule.trim()) miss.push('Matricule produit');
  if (!f.productName.trim()) miss.push('Nom produit');
  if (!f.driveLink.trim()) miss.push('Lien Drive créatives');
  if (!f.websiteUrl.trim()) miss.push('Website URL');
  if (!f.targetingCountryCode) miss.push('Pays de ciblage');
  if (!f.launchDate.trim()) miss.push('Date de lancement');
  if (structureCounts(f).ads < 1) miss.push('Au moins 1 créative');
  // Copy can be provided manually OR generated by Claude from images / a link.
  if (!f.creativesBlock.trim() && f.assetImages.length === 0 && !f.productLink.trim()) {
    miss.push('Ad copy, OU une image / un lien produit (pour génération auto)');
  }
  return miss;
}

/**
 * The full brief/prompt handed to Claude. Faithful to the template: Brief →
 * structure → créatives → rare overrides → fixed rules → final instruction.
 */
export function buildCampaignPrompt(f: AdsCampaignForm): string {
  const event = f.objectif === 'Sales' ? 'Purchase' : 'Lead';
  return `Crée la campagne Meta suivante en respectant STRICTEMENT les règles fixes. Si une valeur manque, applique la valeur par défaut.

== BRIEF ==
Nom de campagne : ${campaignName(f) || '(à composer selon la règle)'}
Matricule : ${f.matricule || '—'}
Produit : ${f.productName || '—'}
Objectif : ${f.objectif} (event : ${event})
CTA : ${f.cta}
Ciblage (Pays / Ville) : ${targetingLabel(f) || '—'}
Date de lancement : ${f.launchDate || '—'} (début 00:00)
Action finale : ${f.finalAction === 'LIVE' ? 'Publier LIVE' : 'Brouillon (Draft)'}
Website URL : ${f.websiteUrl || '—'}
Display link : ${f.displayLink || '(identique au Website URL)'}
Lien Drive créatives : ${f.driveLink || '—'}

== ${structureText(f)}

== RÉGLAGES COMPTE ==
Budget / Ad Set : ${f.budgetPerAdSet}
Ad Account : ${f.adAccountName || f.adAccount} ${f.adAccountId ? `(id: ${f.adAccountId})` : ''}
Pixel : ${f.pixelName || f.pixel} ${f.pixelId ? `(id: ${f.pixelId})` : ''}
Page Facebook : ${f.facebookPage}
${f.note.trim() ? `Note spéciale : ${f.note.trim()}` : ''}

== SOURCE CRÉATIVE ==
Lien produit (fournisseur) : ${f.productLink.trim() || '—'}
Images jointes : ${f.assetImages.length} image(s) ${f.assetImages.length > 0 ? '(analyse-les en vision)' : ''}

== CRÉATIVES + AD COPY ==
${f.creativesBlock.trim()
  ? f.creativesBlock.trim()
  : `(À GÉNÉRER) Rédige 3 ad copies + scripts vidéo à fort taux de conversion (style direct-response Alex Hormozi : hook problème fort → grand-slam offer → ancrage d'urgence → CTA explicite). Extrais les features et angles uniques depuis l'image et le lien. AUCUN nom de pays, ville, ni monnaie dans les textes. Une créative par Ad Set.`}

== ${FIXED_RULES}

Avant publication, vérifie la checklist puis ${f.finalAction === 'LIVE' ? 'publie en LIVE' : 'laisse en brouillon (Draft)'}.`;
}
