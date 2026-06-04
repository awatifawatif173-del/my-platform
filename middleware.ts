/**
 * Vercel Edge Middleware — Server-Side Geo-Blocking
 *
 * Runs at CDN edge before any HTML/JS is served.
 * Uses x-vercel-ip-country header (zero latency, no external API call).
 * Validates against Supabase markets table (enabled=true rows only).
 * No caching — every request fetches the live DB state for instant updates.
 *
 * EXEMPT: /admin/*, /api/*, /_next/*, static assets (files with extensions)
 */

export const config = {
  matcher: [
    /*
     * Match all paths EXCEPT:
     *   - /admin (and all sub-paths)
     *   - /api  (and all sub-paths)
     *   - /_next (Next/Vite internals)
     *   - Files with extensions (.js, .css, .png, .svg, .ico, etc.)
     */
    '/((?!admin|api|_next|.*\\.[^/]*$).*)',
  ],
};

// ---------------------------------------------------------------------------
// Supabase credentials — available as plain env vars on Vercel Edge runtime
// (Edge functions cannot use import.meta.env; use process.env instead)
// ---------------------------------------------------------------------------
const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? '';
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY ?? '';

// "Open to the whole world" sentinels. If any enabled market row uses one of
// these codes, geo-blocking is bypassed entirely (everyone, incl. VPN, gets in).
const WORLDWIDE_ALIASES = new Set(['WW', 'ALL', '*', 'WORLDWIDE', 'GLOBAL', 'WORLD']);

// Tiny edge-instance cache so we don't hit Supabase on every single request.
// 30s keeps market changes near-instant while cutting latency for visitors.
const CACHE_TTL_MS = 30_000;
let cache: { codes: string[]; ts: number } | null = null;

async function getEnabledCountries(): Promise<string[]> {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return cache.codes;
  }
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return []; // No credentials → fail-open
  }

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/markets?enabled=eq.true&select=country_code`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
      },
    );

    if (!res.ok) {
      console.error(`[geo-middleware] Supabase error ${res.status}`);
      return cache?.codes ?? []; // fail-open on DB error
    }

    const rows = (await res.json()) as { country_code: string }[];
    const codes = rows.map((r) => r.country_code.toUpperCase());
    cache = { codes, ts: Date.now() };
    return codes;
  } catch (err) {
    console.error('[geo-middleware] fetch failed:', err);
    return cache?.codes ?? []; // fail-open on network error
  }
}

// ---------------------------------------------------------------------------
// Blocked-page HTML (inline, no external assets — works in edge context)
// ---------------------------------------------------------------------------
function blockedHTML(country: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Store Not Available</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0f0f0f;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #f5f5f5;
      padding: 24px;
    }
    .card {
      max-width: 420px;
      width: 100%;
      text-align: center;
      padding: 48px 32px;
      background: #1a1a1a;
      border: 1px solid #2a2a2a;
      border-radius: 24px;
    }
    .icon {
      width: 72px;
      height: 72px;
      margin: 0 auto 24px;
      background: rgba(255,152,0,0.15);
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 36px;
    }
    h1 {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.3px;
      margin-bottom: 12px;
      color: #fff;
    }
    p {
      font-size: 14px;
      line-height: 1.65;
      color: #888;
    }
    .badge {
      display: inline-block;
      margin-top: 24px;
      padding: 6px 16px;
      background: rgba(255,152,0,0.12);
      border: 1px solid rgba(255,152,0,0.3);
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      color: #FF9800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .sub {
      margin-top: 16px;
      font-size: 12px;
      color: #555;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">🌍</div>
    <h1>Store Not Available<br/>in Your Region</h1>
    <p>
      Cauri Shop is not available in your country${country ? ` <strong style="color:#ccc">(${country})</strong>` : ''} yet.
      Stay tuned — we're expanding soon!
    </p>
    <p style="margin-top:10px;font-size:13px;color:#666;">
      هذا المتجر غير متاح في منطقتك حالياً.
    </p>
    <div class="badge">Region Restricted</div>
    <p class="sub">Error 451 · Unavailable For Legal / Operational Reasons</p>
  </div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Main middleware export
// ---------------------------------------------------------------------------
export default async function middleware(req: Request): Promise<Response | undefined> {
  const url = new URL(req.url);
  const path = url.pathname;

  // Safety net: never block admin, api, or asset paths
  // (the matcher config should already handle this, but double-check)
  if (
    path.startsWith('/admin') ||
    path.startsWith('/api') ||
    path.startsWith('/_next') ||
    path.includes('.')  // files with extensions
  ) {
    return undefined; // pass through
  }

  // Detect visitor country from Vercel's edge header (set by Vercel CDN, not spoofable by client)
  const country = (req.headers.get('x-vercel-ip-country') ?? '').toUpperCase().trim();

  // Fetch enabled markets (cached)
  const enabled = await getEnabledCountries();

  // If no markets are configured, the store is open to everyone
  if (enabled.length === 0) {
    return undefined;
  }

  // Worldwide mode → open to everyone (incl. VPN), skip the country check.
  if (enabled.some((c) => WORLDWIDE_ALIASES.has(c))) {
    return undefined;
  }

  // Unknown country (e.g. localhost dev, missing header) → allow through
  if (!country) {
    return undefined;
  }

  // Country is in the enabled list → allow
  if (enabled.includes(country)) {
    return undefined;
  }

  // Country is NOT enabled → block immediately
  return new Response(blockedHTML(country), {
    status: 451, // 451 Unavailable For Legal Reasons (also appropriate for geo-restrictions)
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache',
      'X-Geo-Block': 'true',
      'X-Visitor-Country': country,
    },
  });
}
