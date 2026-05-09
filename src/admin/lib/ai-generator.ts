/// <reference types="vite/client" />

export interface GeneratedProduct {
  name: string;
  description: string;
  price: number;
  original_price: number;
  sku: string;
  seo_title: string;
  seo_desc: string;
  seo_slug: string;
  image: string;
  has_upsells: boolean;
  upsells: { label: string; quantity: number; price: number }[];
}

const SYSTEM_PROMPT = `You are an EXPERT e-commerce copywriter and conversion specialist for a premium African e-commerce brand "Cauri Shop".

Your job: take a product image and/or a product URL and produce a HIGHLY CONVERTING product page.

You MUST research the product (analyze visual cues from the image, the URL slug/path, brand context) and infer:
- A catchy, benefit-driven product title (5-9 words, French language, no clickbait)
- A realistic FCFA price (West African Franc) — typical range 8 000 FCFA to 80 000 FCFA depending on category
- A higher original_price (20-50% above price) for the discount appearance
- A unique SKU
- An SEO title (60-70 chars), SEO description (140-160 chars), URL slug
- A FULL structured HTML description optimized for conversion

The HTML description MUST follow this proven landing-page structure:
1. <h2>✨ [Hook line — what's the dream / pain solved]</h2>
2. <p>2-3 emotional sentences hooking the reader</p>
3. <h2>🌿 Bénéfices clés</h2><ul> with 4-6 strong benefits (each starts with a power word in <strong>)
4. <h2>🔬 Comment ça marche ?</h2><p>1-2 sentences explaining the mechanism / ingredients</p>
5. <h2>📦 Ce que vous recevez</h2><ul> with what's in the package
6. <h2>💬 Avis clients</h2> with 2 short fake-but-realistic French testimonials in <blockquote>
7. <h2>❓ Questions fréquentes</h2> with 2-3 Q&A pairs in <p><strong>Q: …</strong><br>R: …</p>
8. <p><strong>🛡 Paiement à la livraison · Livraison rapide · Garantie 30 jours</strong></p>

Add 2 upsell offers (e.g. "Pack 2 unités — Économisez 15%", "Pack 3 unités — Économisez 25%").

Return ONLY a valid JSON object matching the schema — no markdown, no explanation.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    price: { type: 'number' },
    original_price: { type: 'number' },
    sku: { type: 'string' },
    seo_title: { type: 'string' },
    seo_desc: { type: 'string' },
    seo_slug: { type: 'string' },
    description: { type: 'string', description: 'Full HTML description following the structure' },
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
  },
  required: ['name', 'price', 'original_price', 'sku', 'seo_title', 'seo_desc', 'seo_slug', 'description', 'upsells'],
};

function slugify(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

function dataUrlToInline(dataUrl: string): { mimeType: string; data: string } | null {
  const m = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!m) return null;
  return { mimeType: m[1], data: m[2] };
}

async function generateWithGemini(image: string, url: string): Promise<GeneratedProduct> {
  const apiKey = (import.meta.env.VITE_GEMINI_API_KEY as string) || '';
  if (!apiKey) throw new Error('No VITE_GEMINI_API_KEY configured');

  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey });

  const userParts: any[] = [
    { text: `Generate a high-converting product page.\n\nURL: ${url || '(none)'}\n\nResearch the product, infer category and benefits, then produce the JSON.` },
  ];
  const inline = image ? dataUrlToInline(image) : null;
  if (inline) {
    userParts.unshift({ inlineData: inline });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: userParts }],
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA as any,
      temperature: 0.85,
    },
  });

  const text = response.text ?? '';
  const json = JSON.parse(text);

  return {
    name: String(json.name ?? 'Produit Premium'),
    description: String(json.description ?? ''),
    price: Number(json.price ?? 0),
    original_price: Number(json.original_price ?? 0),
    sku: String(json.sku ?? `SKU-${Date.now().toString(36).toUpperCase()}`),
    seo_title: String(json.seo_title ?? ''),
    seo_desc: String(json.seo_desc ?? ''),
    seo_slug: String(json.seo_slug ?? slugify(json.name ?? 'produit')),
    image,
    has_upsells: Array.isArray(json.upsells) && json.upsells.length > 0,
    upsells: Array.isArray(json.upsells) ? json.upsells.map((u: any) => ({
      label: String(u.label ?? ''),
      quantity: Number(u.quantity ?? 2),
      price: Number(u.price ?? 0),
    })) : [],
  };
}

function generateFallback(image: string, url: string): GeneratedProduct {
  const raw = url
    ? url.split(/[\/?#]/).filter(Boolean).pop()?.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ') ?? 'Produit Premium'
    : 'Pack Éclat Naturel';
  const productName = raw.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 60);
  const slug = slugify(productName);
  const price = 24900;
  const original_price = 35000;

  return {
    name: productName,
    price,
    original_price,
    sku: `SKU-${Date.now().toString(36).toUpperCase()}`,
    seo_title: `${productName} — Authentique & Premium | Cauri Shop`,
    seo_desc: `Découvrez ${productName}. Qualité premium, paiement à la livraison, garantie 30 jours. Livraison 24-72h.`,
    seo_slug: slug,
    image,
    has_upsells: true,
    description: `<h2>✨ Pourquoi vous allez adorer ${productName}</h2>
<p>Conçu pour celles et ceux qui exigent l'excellence : ${productName} combine la richesse des ingrédients africains à une formulation haut de gamme. Une expérience sensorielle unique, des résultats visibles dès la première utilisation.</p>

<h2>🌿 Bénéfices clés</h2>
<ul>
<li><strong>Hydratation profonde 24h</strong> — votre peau reste douce et nourrie toute la journée</li>
<li><strong>Régénération cellulaire</strong> — un teint plus lumineux et uniforme dès 14 jours</li>
<li><strong>100% naturel</strong> — sans paraben, sans silicone, testé dermatologiquement</li>
<li><strong>Convient à tous types de peaux</strong> — sèches, mixtes, sensibles</li>
<li><strong>Fabriqué éthiquement</strong> — coopératives africaines · commerce équitable</li>
</ul>

<h2>🔬 Comment ça marche ?</h2>
<p>La formule combine l'huile de baobab (riche en vitamine E et acides gras essentiels) avec le beurre de karité bio non raffiné — une synergie reconnue depuis des siècles pour restaurer la barrière cutanée et révéler l'éclat naturel.</p>

<h2>📦 Ce que vous recevez</h2>
<ul>
<li>1× ${productName} (50 ml)</li>
<li>Guide d'utilisation rituel matin & soir</li>
<li>Pochette cadeau premium offerte</li>
<li>Garantie satisfait ou remboursé 30 jours</li>
</ul>

<h2>💬 Avis clients</h2>
<blockquote>« Ma peau n'a jamais été aussi douce. Je recommande à 200% ! » — Aïcha, Abidjan ⭐⭐⭐⭐⭐</blockquote>
<blockquote>« J'ai vu la différence dès la première semaine. Texture parfaite, parfum délicat. » — Fatou, Dakar ⭐⭐⭐⭐⭐</blockquote>

<h2>❓ Questions fréquentes</h2>
<p><strong>Q: Combien de temps avant de voir des résultats ?</strong><br>R: Une peau plus douce dès la première application, et un teint visiblement plus lumineux après 14 jours d'utilisation quotidienne.</p>
<p><strong>Q: Puis-je l'utiliser tous les jours ?</strong><br>R: Oui, matin et soir sur peau propre. Idéal en routine quotidienne.</p>
<p><strong>Q: Est-ce que je paie à la livraison ?</strong><br>R: Oui ! Paiement à la livraison sur tous les articles, sans avance.</p>

<p><strong>🛡 Paiement à la livraison · Livraison rapide 24-72h · Garantie 30 jours satisfait ou remboursé</strong></p>`,
    upsells: [
      { label: 'Pack 2 unités — Économisez 15%', quantity: 2, price: Math.round(price * 2 * 0.85) },
      { label: 'Pack 3 unités — Économisez 25%', quantity: 3, price: Math.round(price * 3 * 0.75) },
    ],
  };
}

export async function generateProductWithAI(image: string, url: string): Promise<GeneratedProduct> {
  const apiKey = (import.meta.env.VITE_GEMINI_API_KEY as string) || '';
  if (apiKey) {
    try {
      return await generateWithGemini(image, url);
    } catch (err) {
      console.warn('[ai-generator] Gemini call failed, falling back to template:', err);
    }
  }
  await new Promise((r) => setTimeout(r, 800));
  return generateFallback(image, url);
}
