/**
 * Runtime AI provider config for the "Génération par IA" flow.
 *
 * Stored in localStorage so adding an API key in the settings panel takes
 * effect IMMEDIATELY — no rebuild, no env var. The generator reads the key
 * from here first, then falls back to the build-time VITE_GEMINI_API_KEY.
 *
 * Security note: like the existing Gemini key, this runs client-side, so the
 * key is visible in the browser. Use a key scoped/limited to image+text
 * generation. (A server-side proxy is the hardening path if needed later.)
 */
export type AiProvider = 'gemini' | 'nanobanana' | 'openai';

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
}

export const AI_PROVIDERS: { id: AiProvider; label: string; hint: string }[] = [
  { id: 'gemini', label: 'Google Gemini', hint: 'Recherche + génération d\'images' },
  { id: 'nanobanana', label: 'Nano Banana (Gemini Image)', hint: 'Clé Google AI Studio' },
  { id: 'openai', label: 'ChatGPT (OpenAI)', hint: 'Clé OpenAI' },
];

const KEY = 'cauri_ai_config_v1';
const DEFAULT: AiConfig = { provider: 'gemini', apiKey: '' };

export function getAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    return {
      provider: (['gemini', 'nanobanana', 'openai'] as const).includes(parsed.provider as AiProvider)
        ? (parsed.provider as AiProvider) : 'gemini',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
    };
  } catch {
    return { ...DEFAULT };
  }
}

export function setAiConfig(cfg: AiConfig): void {
  try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* ignore */ }
}

/** The active API key (runtime config first, then build-time env fallback). */
export function getAiApiKey(): string {
  const fromCfg = getAiConfig().apiKey.trim();
  if (fromCfg) return fromCfg;
  try {
    return ((import.meta as { env?: Record<string, string> }).env?.VITE_GEMINI_API_KEY || '').trim();
  } catch {
    return '';
  }
}

/** True when a key is configured (drives the "connecté" indicator). */
export function isAiConfigured(): boolean {
  return getAiApiKey().length > 0;
}
