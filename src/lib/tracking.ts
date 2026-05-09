/**
 * Real-time visitor tracking.
 * - Generates a stable session ID (sessionStorage)
 * - Geolocates the visitor via ipapi.co (free tier, HTTPS)
 * - Upserts a row into Supabase `sessions` table
 * - Heartbeats every 30s by updating last_seen
 *
 * The admin dashboard reads `sessions` where last_seen > now()-90s
 * to determine "live" visitors and their geo locations.
 */
/// <reference types="vite/client" />
import { supabase } from './supabase';

const SESSION_KEY = 'cauri_session_id';
const HEARTBEAT_MS = 30_000;

interface IPGeo {
  ip: string;
  country_code: string;
  country_name: string;
  city: string;
  latitude: number;
  longitude: number;
}

let cachedGeo: IPGeo | null = null;

function getOrCreateSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID?.() ?? `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `s-${Date.now()}`;
  }
}

async function fetchGeo(): Promise<IPGeo | null> {
  if (cachedGeo) return cachedGeo;
  try {
    const res = await fetch('https://ipapi.co/json/');
    if (!res.ok) return null;
    const j = await res.json();
    cachedGeo = {
      ip: j.ip ?? '',
      country_code: j.country_code ?? '',
      country_name: j.country_name ?? '',
      city: j.city ?? '',
      latitude: typeof j.latitude === 'number' ? j.latitude : 0,
      longitude: typeof j.longitude === 'number' ? j.longitude : 0,
    };
    return cachedGeo;
  } catch {
    return null;
  }
}

async function upsertSession(page: string): Promise<void> {
  const id = getOrCreateSessionId();
  const geo = await fetchGeo();
  await supabase.from('sessions').upsert({
    id,
    ip: geo?.ip ?? '',
    country: geo?.country_code ?? '',
    country_name: geo?.country_name ?? '',
    city: geo?.city ?? '',
    lat: geo?.latitude ?? 0,
    lng: geo?.longitude ?? 0,
    user_agent: navigator.userAgent.slice(0, 200),
    page,
    last_seen: new Date().toISOString(),
  });
}

let trackingStarted = false;
let heartbeatTimer: number | null = null;

/**
 * Start session tracking. Safe to call from multiple components — only
 * runs once per page lifecycle.
 */
export function startTracking(getPage: () => string = () => location.pathname): void {
  if (trackingStarted) return;
  trackingStarted = true;
  void upsertSession(getPage());
  heartbeatTimer = window.setInterval(() => {
    void upsertSession(getPage());
  }, HEARTBEAT_MS);
  const sessionCleanup = () => {
    const u = (import.meta.env.VITE_SUPABASE_URL as string) || '';
    const k = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || '';
    if (!u || !k) return;
    void fetch(`${u}/rest/v1/sessions?id=eq.${getOrCreateSessionId()}`, {
      method: 'DELETE',
      headers: { apikey: k, Authorization: `Bearer ${k}` },
      keepalive: true,
    });
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sessionCleanup(); });
  window.addEventListener('pagehide', sessionCleanup, { once: false });
}

export function stopTracking(): void {
  if (heartbeatTimer != null) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  trackingStarted = false;
}

/** Get the visitor's geo (cached, fetched once per session). */
export async function getVisitorGeo(): Promise<IPGeo | null> {
  return fetchGeo();
}

// ──────────────────────────────────────────────────────────────
// Admin queries
// ──────────────────────────────────────────────────────────────
export interface LiveSession {
  id: string;
  country: string;
  country_name: string;
  city: string;
  lat: number;
  lng: number;
}

/** Active = last_seen within 90s. */
export async function fetchLiveSessions(): Promise<LiveSession[]> {
  const cutoff = new Date(Date.now() - 90_000).toISOString();
  const { data, error } = await supabase
    .from('sessions')
    .select('id, country, country_name, city, lat, lng, last_seen')
    .gte('last_seen', cutoff);
  if (error) { console.error('[tracking] fetchLiveSessions', error); return []; }
  return (data ?? []) as LiveSession[];
}

/** Subscribe to session changes (INSERT + UPDATE). Returns unsubscribe fn. */
export function subscribeToSessions(onChange: () => void): () => void {
  const name = `sessions-rt-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const channel = supabase
    .channel(name)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, onChange)
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}
