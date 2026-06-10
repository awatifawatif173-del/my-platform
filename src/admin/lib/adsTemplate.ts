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

export type Objectif = 'Lead' | 'Sales';
export type FinalAction = 'Draft' | 'LIVE';
export type CTA = 'Order Now' | 'Shop Now';
export type StructureMode = 'auto' | 'custom';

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
  targeting: string;      // "Pays / Ville", e.g. "Côte d'Ivoire / Abidjan"
  launchDate: string;     // YYYY-MM-DD
  finalAction: FinalAction;
  cta: CTA;

  // ── Structure ──
  structureMode: StructureMode;
  /** auto: number of creatives in Drive = number of ad sets (1 ad each). */
  creativesCount: number;
  /** custom: explicit ad sets, each with its own creative count. */
  adSets: AdSetSpec[];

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
  countryLabel?: string;
}): AdsCampaignForm {
  return {
    matricule: p.sku ?? '',
    productName: p.name ?? '',
    driveLink: '',
    websiteUrl: p.seo_slug ? `${STORE_BASE}/products/${p.seo_slug}` : '',
    displayLink: '',
    objectif: 'Lead',
    targeting: p.countryLabel ?? '',
    launchDate: '',
    finalAction: 'Draft',
    cta: 'Order Now',
    structureMode: 'auto',
    creativesCount: 3,
    adSets: [{ creatives: 1 }, { creatives: 1 }, { creatives: 1 }],
    budgetPerAdSet: ADS_DEFAULTS.budgetPerAdSet,
    adAccount: ADS_DEFAULTS.adAccount,
    pixel: ADS_DEFAULTS.pixel,
    facebookPage: ADS_DEFAULTS.facebookPage,
    note: '',
    creativesBlock: '',
  };
}

/** "B123 Côte Ensemble Santoni" — matricule + first word of the country + product. */
export function campaignName(f: AdsCampaignForm): string {
  const firstCountryWord = (f.targeting.split('/')[0] ?? '').trim().split(/\s+/)[0] ?? '';
  return [f.matricule, firstCountryWord, f.productName].map((s) => s.trim()).filter(Boolean).join(' ');
}

/** Total ad sets / ads implied by the chosen structure. */
export function structureCounts(f: AdsCampaignForm): { adSets: number; ads: number } {
  if (f.structureMode === 'custom') {
    const adSets = f.adSets.length;
    const ads = f.adSets.reduce((s, a) => s + Math.max(0, a.creatives || 0), 0);
    return { adSets, ads };
  }
  const n = Math.max(0, f.creativesCount || 0);
  return { adSets: n, ads: n }; // 1 ad per ad set
}

function structureText(f: AdsCampaignForm): string {
  const { adSets, ads } = structureCounts(f);
  if (f.structureMode === 'custom') {
    const lines = f.adSets.map((a, i) => `   - Ad Set ${i + 1} : ${a.creatives} créative(s) / ad(s)`);
    return `Structure (personnalisée) : ${adSets} Ad Set(s), ${ads} Ad(s) au total.\n${lines.join('\n')}`;
  }
  return `Structure (auto) : ${adSets} Ad Set(s) = ${f.creativesCount} créative(s), 1 Ad par Ad Set.`;
}

/** Which Brief fields are still missing (drives the pre-send checklist). */
export function missingFields(f: AdsCampaignForm): string[] {
  const miss: string[] = [];
  if (!f.matricule.trim()) miss.push('Matricule produit');
  if (!f.productName.trim()) miss.push('Nom produit');
  if (!f.driveLink.trim()) miss.push('Lien Drive créatives');
  if (!f.websiteUrl.trim()) miss.push('Website URL');
  if (!f.targeting.trim()) miss.push('Pays / Ville ciblage');
  if (!f.launchDate.trim()) miss.push('Date de lancement');
  if (structureCounts(f).ads < 1) miss.push('Au moins 1 créative');
  if (!f.creativesBlock.trim()) miss.push('Bloc créatives + Ad Copy');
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
Ciblage (Pays / Ville) : ${f.targeting || '—'}
Date de lancement : ${f.launchDate || '—'} (début 00:00)
Action finale : ${f.finalAction === 'LIVE' ? 'Publier LIVE' : 'Brouillon (Draft)'}
Website URL : ${f.websiteUrl || '—'}
Display link : ${f.displayLink || '(identique au Website URL)'}
Lien Drive créatives : ${f.driveLink || '—'}

== ${structureText(f)}

== RÉGLAGES COMPTE ==
Budget / Ad Set : ${f.budgetPerAdSet}
Ad Account : ${f.adAccount}
Pixel : ${f.pixel}
Page Facebook : ${f.facebookPage}
${f.note.trim() ? `Note spéciale : ${f.note.trim()}` : ''}

== CRÉATIVES + AD COPY ==
${f.creativesBlock.trim() || '(coller ici : nom de fichier exact + Primary Text + Headline + Description par créative)'}

== ${FIXED_RULES}

Avant publication, vérifie la checklist puis ${f.finalAction === 'LIVE' ? 'publie en LIVE' : 'laisse en brouillon (Draft)'}.`;
}
