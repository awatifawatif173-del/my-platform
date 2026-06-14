/// <reference types="vite/client" />
/**
 * AI Product Generation Pipeline — "Visual Funnel" architecture.
 *
 *   Step A — Deep Research (Gemini text)        : marketing angles, pain points, audience
 *   Step B — Gallery Images (Gemini "NanoBanana"): 4 ultra-premium 1:1 studio photos
 *   Step C — Meta (Gemini text)                  : title, FCFA pricing, upsells, SEO
 *   Step D — Visual Landing (NanoBanana)         : 3-5 tall infographic banners
 *   Step E — Assemble                            : stack landing images into TipTap HTML
 *
 * Each stage emits progress via onProgress so the UI can render a Deep Work modal.
 * Every stage has a graceful fallback so a partial pipeline still produces a usable product.
 */

// ──────────────────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────────────────
export type PipelineStage =
  | 'idle'
  | 'analyzing'
  | 'gallery'
  | 'meta'
  | 'landing'
  | 'assembling'
  | 'done'
  | 'error';

export interface PipelineProgress {
  stage: PipelineStage;
  message: string;
  detail?: string;
  percent: number;
}

export interface GeneratedProduct {
  name: string;
  description: string;        // HTML — stacked <img> landing page
  price: number;
  original_price: number;
  sku: string;
  seo_title: string;
  seo_desc: string;
  seo_slug: string;
  image: string;              // primary (= images[0])
  images: string[];           // 4 studio gallery images
  landingImages: string[];    // 3-5 infographic banners (also embedded in description)
  has_upsells: boolean;
  upsells: { label: string; quantity: number; price: number }[];
}

interface ResearchResult {
  category: string;
  audience: string;
  pain_points: string[];
  benefits: string[];
  visual_descriptors: string;
  ingredient_or_mechanism: string;
  brand_mood: string;
}

interface MetaResult {
  name: string;
  price: number;
  original_price: number;
  sku: string;
  seo_title: string;
  seo_desc: string;
  seo_slug: string;
  upsells: { label: string; quantity: number; price: number }[];
  hook: string;
  benefits: string[];
  steps: string[];
  testimonials: string[];
}

// ──────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────
function slugify(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

function dataUrlToInline(dataUrl: string): { mimeType: string; data: string } | null {
  const m = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!m) return null;
  return { mimeType: m[1], data: m[2] };
}

function safeParseJSON<T>(text: string, fallback: T): T {
  try {
    // strip code fences if present
    const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

// ──────────────────────────────────────────────────────────────
// Image generation — Gemini "NanoBanana" image model
// ──────────────────────────────────────────────────────────────
async function generateNanoBananaImage(ai: any, prompt: string, sourceImage?: string): Promise<string | null> {
  try {
    const parts: any[] = [{ text: prompt }];
    const inline = sourceImage ? dataUrlToInline(sourceImage) : null;
    if (inline) parts.unshift({ inlineData: inline });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: [{ role: 'user', parts }],
      config: {
        responseModalities: ['IMAGE'],
      },
    });

    const candidates = response?.candidates ?? [];
    for (const cand of candidates) {
      const cParts = cand?.content?.parts ?? [];
      for (const p of cParts) {
        if (p?.inlineData?.data) {
          const mime = p.inlineData.mimeType || 'image/png';
          return `data:${mime};base64,${p.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (err) {
    console.warn('[ai] NanoBanana image generation failed:', err);
    return null;
  }
}

// ──────────────────────────────────────────────────────────────
// Stage A — Deep Research
// ──────────────────────────────────────────────────────────────
const RESEARCH_SYSTEM = `You are a senior product strategist for a premium West-African e-commerce brand "Cauri Shop".
Analyze the input product image/URL and produce sharp marketing intelligence.
Output STRICT JSON only — no markdown, no commentary.`;

const RESEARCH_SCHEMA = {
  type: 'object',
  properties: {
    category: { type: 'string', description: 'Product category (e.g. "Soin visage", "Accessoire mode")' },
    audience: { type: 'string', description: 'Target audience in 1 sentence (French)' },
    pain_points: { type: 'array', items: { type: 'string' }, description: '3 pain points (French)' },
    benefits: { type: 'array', items: { type: 'string' }, description: '4-6 strong benefits (French)' },
    visual_descriptors: { type: 'string', description: '2 sentences describing the product visually for an image generator (English, very specific: shape, color, material, packaging)' },
    ingredient_or_mechanism: { type: 'string', description: '1-2 sentences on key ingredient or mechanism (French)' },
    brand_mood: { type: 'string', description: '3-5 mood adjectives for art direction (English, e.g. "warm, editorial, golden-hour, premium")' },
  },
  required: ['category', 'audience', 'pain_points', 'benefits', 'visual_descriptors', 'ingredient_or_mechanism', 'brand_mood'],
};

async function deepResearch(ai: any, image: string, url: string, marketName = ''): Promise<ResearchResult> {
  const marketLine = marketName
    ? `\n\nTARGET MARKET: ${marketName}. Adapt the audience, language, culture, pain points and brand mood to this market specifically. Use the local language/idioms of that market in the copy angles.`
    : '';
  const userParts: any[] = [
    { text: `Research this product. URL: ${url || '(none)'}${marketLine}\n\nReturn the JSON.` },
  ];
  const inline = image ? dataUrlToInline(image) : null;
  if (inline) userParts.unshift({ inlineData: inline });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: userParts }],
    config: {
      systemInstruction: RESEARCH_SYSTEM,
      responseMimeType: 'application/json',
      responseSchema: RESEARCH_SCHEMA as any,
      temperature: 0.7,
    },
  });

  const fallback: ResearchResult = {
    category: 'Produit Premium',
    audience: 'Femmes urbaines 25-45 ans, soucieuses de qualité et d\'authenticité',
    pain_points: ['Manque de produits authentiques', 'Prix élevés en pharmacie', 'Doute sur la qualité'],
    benefits: ['Résultats visibles', '100% naturel', 'Convient à tous types de peaux', 'Livraison rapide'],
    visual_descriptors: 'Premium amber-glass cosmetic bottle with minimalist matte black label, golden cap, elegant product silhouette',
    ingredient_or_mechanism: 'Une formule riche en actifs naturels reconnus pour leurs bienfaits.',
    brand_mood: 'warm, editorial, golden-hour, premium, sophisticated',
  };
  return safeParseJSON<ResearchResult>(response.text ?? '', fallback);
}

// ──────────────────────────────────────────────────────────────
// Stage B — Gallery (4 studio images)
// ──────────────────────────────────────────────────────────────
function galleryPrompts(research: ResearchResult, marketName = ''): string[] {
  const mood = research.brand_mood;
  const subject = research.visual_descriptors;
  // Market-aware branding: adapt models, props and cultural cues to the target
  // market (e.g. Gabon → local complexion, French language, local mood).
  const market = marketName
    ? `Target market: ${marketName} — reflect that culture (local models/complexion, setting and props that feel native to ${marketName}); any text must be in the local language of ${marketName}.`
    : '';
  const brand = 'Branded premium "Cauri Shop" aesthetic, warm orange #FF9800 accent, cohesive luxury look ("واعرة" / striking).';
  return [
    // 1 — Square hero (clean catalogue thumbnail)
    `Ultra-premium 1:1 square product hero photo, pure white seamless studio backdrop, dramatic soft key light upper-left, gentle natural shadow, product perfectly centered and sharp, ${subject}. ${brand} Style: ${mood}, photorealistic, magazine-cover quality, luxury beauty brand. ${market} No people.`,
    // 2 — Tall vertical reel-shaped lifestyle shot
    `Tall vertical 9:16 reel-shaped lifestyle product photo, full-bleed editorial composition, soft window light, ${subject} held/used naturally in a refined real-life scene. ${brand} Style: ${mood}, premium social-reel look, depth and atmosphere. ${market} Subtle short branded headline allowed.`,
    // 3 — Tall vertical macro detail
    `Tall vertical 9:16 reel-shaped 3/4 angle macro shot, focus on product texture and label detail, jewel-tone reflective lighting, ${subject}. ${brand} Style: ${mood}, ultra-sharp, premium vertical composition. ${market} No clutter.`,
    // 4 — Tall vertical "before/after style" stacked benefit shot (reads like one long image)
    `Tall vertical 9:16 reel-shaped product story image that looks like two photos stitched vertically into one long banner: top half a striking hero of ${subject}, bottom half a complementary lifestyle/result scene, seamless transition. ${brand} Style: ${mood}, editorial, cohesive single long image. ${market} Optional small branded caption.`,
  ];
}

async function generateGallery(
  ai: any,
  research: ResearchResult,
  sourceImage: string,
  onProgress: (detail: string, percent: number) => void,
  marketName = '',
): Promise<string[]> {
  const prompts = galleryPrompts(research, marketName);
  const results: (string | null)[] = new Array(prompts.length).fill(null);
  let done = 0;
  await Promise.all(prompts.map(async (prompt, i) => {
    const img = await generateNanoBananaImage(ai, prompt, sourceImage);
    results[i] = img;
    done += 1;
    onProgress(`Studio image ${done}/${prompts.length}`, 25 + Math.round((done / prompts.length) * 20));
  }));
  return results.map((img) => img ?? sourceImage).filter(Boolean) as string[];
}

// ──────────────────────────────────────────────────────────────
// Stage C — Meta (title, pricing, upsells, copy)
// ──────────────────────────────────────────────────────────────
const META_SYSTEM = `You are an elite French e-commerce copywriter for premium West-African cosmetics/lifestyle.
Currency: FCFA. Realistic price range 8 000 - 80 000 FCFA depending on category.
Output STRICT JSON only — no markdown, no commentary.`;

const META_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Catchy benefit-driven product title, French, 5-9 words' },
    price: { type: 'number' },
    original_price: { type: 'number', description: '20-50% above price' },
    sku: { type: 'string' },
    seo_title: { type: 'string' },
    seo_desc: { type: 'string' },
    seo_slug: { type: 'string' },
    upsells: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          quantity: { type: 'number' },
          price: { type: 'number' },
        },
        required: ['label', 'quantity', 'price'],
      },
    },
    hook: { type: 'string', description: 'Short emotional French headline for hero banner (max 7 words)' },
    benefits: { type: 'array', items: { type: 'string' }, description: '3 short benefit pills (French, max 4 words each)' },
    steps: { type: 'array', items: { type: 'string' }, description: '3 short usage steps (French, max 5 words each)' },
    testimonials: { type: 'array', items: { type: 'string' }, description: '2 short French customer quotes (max 14 words each)' },
  },
  required: ['name', 'price', 'original_price', 'sku', 'seo_title', 'seo_desc', 'seo_slug', 'upsells', 'hook', 'benefits', 'steps', 'testimonials'],
};

async function generateMeta(ai: any, research: ResearchResult, marketName = ''): Promise<MetaResult> {
  const marketLine = marketName
    ? `\n\nTARGET MARKET: ${marketName}. Write the title and copy in the local language of that market, with a SHORT branded title and culturally-relevant pricing.`
    : '';
  const userPrompt = `Generate premium product metadata.\n\nResearch:\n${JSON.stringify(research, null, 2)}${marketLine}\n\nReturn the JSON.`;
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    config: {
      systemInstruction: META_SYSTEM,
      responseMimeType: 'application/json',
      responseSchema: META_SCHEMA as any,
      temperature: 0.85,
    },
  });

  const parsed = safeParseJSON<Partial<MetaResult>>(response.text ?? '', {});
  const name = String(parsed.name ?? `${research.category} Premium`);
  const price = Number(parsed.price ?? 24900);
  const original_price = Number(parsed.original_price ?? Math.round(price * 1.4));
  return {
    name,
    price,
    original_price,
    sku: String(parsed.sku ?? `SKU-${Date.now().toString(36).toUpperCase()}`),
    seo_title: String(parsed.seo_title ?? `${name} — Cauri Shop`),
    seo_desc: String(parsed.seo_desc ?? `${name}. Qualité premium · Paiement à la livraison · Garantie 30 jours.`),
    seo_slug: String(parsed.seo_slug ?? slugify(name)),
    upsells: Array.isArray(parsed.upsells) && parsed.upsells.length > 0
      ? parsed.upsells.map((u) => ({ label: String(u.label ?? ''), quantity: Number(u.quantity ?? 2), price: Number(u.price ?? 0) }))
      : [
          { label: 'Pack 2 unités — Économisez 15%', quantity: 2, price: Math.round(price * 2 * 0.85) },
          { label: 'Pack 3 unités — Économisez 25%', quantity: 3, price: Math.round(price * 3 * 0.75) },
        ],
    hook: String(parsed.hook ?? `Découvrez ${name}`),
    benefits: Array.isArray(parsed.benefits) && parsed.benefits.length >= 3
      ? parsed.benefits.slice(0, 3).map(String)
      : research.benefits.slice(0, 3).map(String),
    steps: Array.isArray(parsed.steps) && parsed.steps.length >= 3
      ? parsed.steps.slice(0, 3).map(String)
      : ['Appliquez', 'Massez', 'Profitez'],
    testimonials: Array.isArray(parsed.testimonials) && parsed.testimonials.length >= 2
      ? parsed.testimonials.slice(0, 2).map(String)
      : [
          'Ma peau est transformée, je recommande à 200% !',
          'Résultats visibles dès la première semaine, parfait.',
        ],
  };
}

// ──────────────────────────────────────────────────────────────
// Stage D — Visual Landing (3-5 tall infographic banners)
// ──────────────────────────────────────────────────────────────
function landingPrompts(meta: MetaResult, research: ResearchResult, marketName = ''): string[] {
  const mood = research.brand_mood;
  const subject = research.visual_descriptors;
  const market = marketName
    ? ` Target market: ${marketName} — use the local language and cultural cues of ${marketName} for any on-image text and models.`
    : '';
  const brand = `Brand color: warm orange #FF9800. Typography: sophisticated serif/sans mix. Premium luxury "Cauri Shop" brand aesthetic.${market}`;

  return [
    // 1. Hook + Hero + 3 main benefits
    `Tall vertical 9:16 mobile landing-page banner infographic. Top 1/3: bold elegant French headline "${meta.hook}" in large serif typography over warm cream-to-apricot gradient. Middle 1/3: large hero product photo of ${subject}, soft shadow, centered. Bottom 1/3: three benefit pills in a clean horizontal row with small icons and short French labels: "${meta.benefits[0]}", "${meta.benefits[1]}", "${meta.benefits[2]}". ${brand} Style: ${mood}, magazine editorial layout, generous whitespace.`,

    // 2. How it works — 3 steps
    `Tall vertical 9:16 mobile infographic. Top: bold French headline "Comment ça marche". Below: three numbered circular icons stacked vertically (01, 02, 03) each with a short French step caption next to it: "01 — ${meta.steps[0]}", "02 — ${meta.steps[1]}", "03 — ${meta.steps[2]}". Connecting dotted line between numbers. Background: very soft cream gradient. Subtle product silhouette of ${subject} in low opacity at bottom. ${brand} Style: ${mood}, clean minimal infographic, vertical flow.`,

    // 3. Mechanism / Ingredient highlight
    `Tall vertical 9:16 mobile landing-page banner. Top: French headline "Notre secret". Center: large macro hero illustration related to ${research.ingredient_or_mechanism}. Below: 2-line French caption summarising ${research.ingredient_or_mechanism}. Background: warm beige with subtle organic texture. ${brand} Style: ${mood}, science-meets-luxury aesthetic.`,

    // 4. Social proof — testimonials + stars
    `Tall vertical 9:16 mobile landing page. Top: French headline "Ce que disent nos clientes" in elegant serif. Below: two large stacked customer quote cards, each with a row of 5 gold stars at the top and a French testimonial text: "${meta.testimonials[0]}" then "${meta.testimonials[1]}". Bottom: subtle "+1000 avis 5★" badge. Background: warm cream. ${brand} Style: ${mood}, editorial review layout.`,

    // 5. Trust badges + Guarantee + CTA reinforcement
    `Tall vertical 9:16 mobile landing-page banner. Top: bold French headline "Commandez en toute confiance". Below: three large trust-badge cards stacked or in a 3-column layout, each with a circular icon and short French label — "Paiement à la livraison", "Livraison 24-72h", "Garantie 30 jours". Bottom: small reassurance line "Cauri Shop · Qualité premium garantie". Background: clean cream-to-white gradient. ${brand} Style: ${mood}, conversion-focused, premium.`,
  ];
}

async function generateLanding(
  ai: any,
  meta: MetaResult,
  research: ResearchResult,
  onProgress: (detail: string, percent: number) => void,
  marketName = '',
): Promise<string[]> {
  const prompts = landingPrompts(meta, research, marketName);
  const results: (string | null)[] = new Array(prompts.length).fill(null);
  let done = 0;
  await Promise.all(prompts.map(async (prompt, i) => {
    const img = await generateNanoBananaImage(ai, prompt);
    results[i] = img;
    done += 1;
    onProgress(`Banner ${done}/${prompts.length}`, 65 + Math.round((done / prompts.length) * 25));
  }));
  return results.filter((s): s is string => !!s);
}

// ──────────────────────────────────────────────────────────────
// Stage E — Assemble HTML description from stacked images
// ──────────────────────────────────────────────────────────────
function assembleDescriptionHTML(landingImages: string[], meta: MetaResult): string {
  if (landingImages.length === 0) {
    // Fallback to a text-rich description if image gen failed entirely
    return `<h2>${meta.hook}</h2>
<p>${meta.testimonials[0] ?? ''}</p>
<h2>Bénéfices clés</h2>
<ul>${meta.benefits.map((b) => `<li><strong>${b}</strong></li>`).join('')}</ul>
<h2>Comment ça marche</h2>
<ol>${meta.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
<h2>Avis clients</h2>
${meta.testimonials.map((t) => `<blockquote>${t} ⭐⭐⭐⭐⭐</blockquote>`).join('')}
<p><strong>🛡 Paiement à la livraison · Livraison 24-72h · Garantie 30 jours</strong></p>`;
  }
  return landingImages.map((src) => `<img src="${src}" alt="${meta.name}" />`).join('');
}

// ──────────────────────────────────────────────────────────────
// Fallback (no API key or full pipeline failure)
// ──────────────────────────────────────────────────────────────
function generateFallback(image: string, url: string): GeneratedProduct {
  const raw = url
    ? url.split(/[\/?#]/).filter(Boolean).pop()?.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ') ?? 'Produit Premium'
    : 'Pack Éclat Naturel';
  const productName = raw.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 60);
  const slug = slugify(productName);
  const price = 24900;
  const original_price = 35000;
  const fallbackImages = image ? [image, image, image, image] : [];

  return {
    name: productName,
    price,
    original_price,
    sku: `SKU-${Date.now().toString(36).toUpperCase()}`,
    seo_title: `${productName} — Authentique & Premium | Cauri Shop`,
    seo_desc: `Découvrez ${productName}. Qualité premium, paiement à la livraison, garantie 30 jours.`,
    seo_slug: slug,
    image: image || '',
    images: fallbackImages,
    landingImages: [],
    has_upsells: true,
    description: `<h2>✨ Découvrez ${productName}</h2>
<p>Une expérience premium pensée pour celles et ceux qui exigent l'excellence.</p>
<h2>🌿 Bénéfices clés</h2>
<ul>
<li><strong>Qualité premium</strong></li>
<li><strong>Résultats visibles</strong></li>
<li><strong>100% authentique</strong></li>
</ul>
<p><strong>🛡 Paiement à la livraison · Livraison 24-72h · Garantie 30 jours</strong></p>`,
    upsells: [
      { label: 'Pack 2 unités — Économisez 15%', quantity: 2, price: Math.round(price * 2 * 0.85) },
      { label: 'Pack 3 unités — Économisez 25%', quantity: 3, price: Math.round(price * 3 * 0.75) },
    ],
  };
}

// ──────────────────────────────────────────────────────────────
// Public entry point
// ──────────────────────────────────────────────────────────────
export async function generateProductWithAI(
  image: string,
  url: string,
  onProgress?: (p: PipelineProgress) => void,
  opts?: { marketName?: string },
): Promise<GeneratedProduct> {
  const emit = (p: PipelineProgress) => { try { onProgress?.(p); } catch { /* swallow */ } };
  const marketName = opts?.marketName?.trim() || '';

  // Runtime key (from the Settings panel) first, then the build-time env var.
  const { getAiApiKey } = await import('./aiConfig');
  const apiKey = getAiApiKey();
  if (!apiKey) {
    emit({ stage: 'analyzing', message: 'Aucune clé API — génération par modèle local', percent: 10 });
    await new Promise((r) => setTimeout(r, 600));
    const fallback = generateFallback(image, url);
    emit({ stage: 'done', message: 'Terminé', percent: 100 });
    return fallback;
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });

    // Stage A
    emit({ stage: 'analyzing', message: '1. Analyse approfondie du produit…', detail: marketName ? `Marché : ${marketName}` : 'Audience, douleurs, angles marketing', percent: 5 });
    const research = await deepResearch(ai, image, url, marketName);
    emit({ stage: 'analyzing', message: '1. Analyse approfondie du produit…', detail: `Catégorie : ${research.category}`, percent: 22 });

    // Stage B
    emit({ stage: 'gallery', message: '2. Génération des photos du produit…', detail: '4 photos brandées (carré + reels verticaux)', percent: 25 });
    const galleryImages = await generateGallery(ai, research, image, (detail, percent) => {
      emit({ stage: 'gallery', message: '2. Génération des photos du produit…', detail, percent });
    }, marketName);
    const usableGallery = galleryImages.length > 0 ? galleryImages : (image ? [image] : []);

    // Stage C
    emit({ stage: 'meta', message: '3. Conception du titre, prix et offres…', detail: 'Copywriting premium FCFA', percent: 50 });
    const meta = await generateMeta(ai, research, marketName);
    emit({ stage: 'meta', message: '3. Conception du titre, prix et offres…', detail: meta.name, percent: 62 });

    // Stage D
    emit({ stage: 'landing', message: '4. Design de la landing page infographique…', detail: '3-5 bannières verticales', percent: 65 });
    const landingImages = await generateLanding(ai, meta, research, (detail, percent) => {
      emit({ stage: 'landing', message: '4. Design de la landing page infographique…', detail, percent });
    }, marketName);

    // Stage E
    emit({ stage: 'assembling', message: '5. Assemblage du funnel visuel…', detail: 'Empilement des bannières', percent: 92 });
    const description = assembleDescriptionHTML(landingImages, meta);

    const result: GeneratedProduct = {
      name: meta.name,
      price: meta.price,
      original_price: meta.original_price,
      sku: meta.sku,
      seo_title: meta.seo_title,
      seo_desc: meta.seo_desc,
      seo_slug: meta.seo_slug,
      image: usableGallery[0] ?? image ?? '',
      images: usableGallery,
      landingImages,
      description,
      has_upsells: meta.upsells.length > 0,
      upsells: meta.upsells,
    };

    emit({ stage: 'done', message: 'Funnel premium prêt ✨', percent: 100 });
    return result;
  } catch (err) {
    console.warn('[ai-generator] pipeline failure, falling back:', err);
    emit({ stage: 'error', message: 'Échec partiel — modèle de secours utilisé', percent: 100 });
    return generateFallback(image, url);
  }
}
