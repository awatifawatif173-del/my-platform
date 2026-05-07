import { useEffect, useMemo, useState } from 'react';
import { fetchLiveSessions, subscribeToSessions, LiveSession } from '../../lib/tracking';
import { flagEmoji } from '../../lib/flags';

// lng/lat → SVG x/y in 1000×500 viewBox (equirectangular)
function project(lng: number, lat: number): [number, number] {
  return [(lng + 180) / 360 * 1000, (90 - lat) / 180 * 500];
}

// Simplified continent paths (1000×500 equirectangular)
const LAND_PATHS = [
  // North America
  'M 55 92 L 102 72 L 148 75 L 196 80 L 232 88 L 258 102 L 285 125 L 312 155 L 342 172 L 348 192 L 322 215 L 298 238 L 264 252 L 222 265 L 198 268 L 178 258 L 163 238 L 178 202 L 172 182 L 145 168 L 92 148 L 42 130 Z',
  // Greenland
  'M 298 38 L 368 36 L 395 52 L 388 82 L 340 90 L 305 78 Z',
  // Central America
  'M 222 265 L 263 252 L 276 280 L 252 294 L 228 285 Z',
  // South America
  'M 205 298 L 262 272 L 308 272 L 375 298 L 402 332 L 422 382 L 392 428 L 342 448 L 285 432 L 255 388 L 240 348 L 218 322 Z',
  // Europe
  'M 468 115 L 500 108 L 522 115 L 542 108 L 562 112 L 582 120 L 592 132 L 578 148 L 552 152 L 522 148 L 492 150 L 472 140 Z',
  // UK
  'M 478 105 L 490 102 L 498 108 L 488 115 L 478 112 Z',
  // Scandinavia
  'M 520 72 L 542 68 L 558 78 L 552 98 L 535 105 L 520 100 Z',
  // Africa
  'M 448 155 L 478 148 L 510 152 L 548 145 L 572 155 L 618 162 L 642 175 L 652 200 L 648 232 L 632 252 L 615 288 L 602 318 L 578 342 L 548 360 L 512 358 L 482 338 L 462 305 L 448 278 L 440 248 L 442 220 L 450 195 Z',
  // Madagascar
  'M 620 295 L 635 285 L 645 300 L 638 328 L 622 322 Z',
  // Middle East
  'M 595 162 L 628 162 L 658 178 L 668 205 L 652 232 L 632 252 L 618 245 L 608 222 L 598 198 Z',
  // Asia
  'M 558 108 L 625 88 L 700 78 L 780 72 L 862 78 L 922 95 L 938 128 L 935 168 L 912 205 L 882 225 L 852 235 L 812 248 L 778 262 L 748 272 L 722 268 L 698 252 L 672 245 L 645 238 L 622 248 L 608 222 L 595 198 L 578 165 L 555 152 L 548 132 L 555 118 Z',
  // India
  'M 658 178 L 692 178 L 712 198 L 718 228 L 702 258 L 678 272 L 658 252 L 648 232 L 652 205 Z',
  // SE Asia
  'M 778 262 L 812 248 L 838 268 L 842 295 L 820 305 L 795 292 Z',
  // Japan
  'M 892 132 L 908 128 L 918 142 L 905 155 L 892 148 Z',
  // Australia
  'M 802 280 L 872 272 L 922 285 L 938 338 L 898 362 L 835 358 L 800 335 L 792 308 Z',
  // NZ
  'M 948 358 L 958 348 L 968 368 L 958 380 L 948 372 Z',
  // Antarctica
  'M 50 468 L 950 468 L 970 490 L 30 490 Z',
];

interface PingPoint {
  cx: number;
  cy: number;
  country: string;
  city: string;
  count: number;
}

export function WorldMap({ small = false }: { small?: boolean }) {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    let mounted = true;
    const refresh = async () => {
      const data = await fetchLiveSessions();
      if (mounted) setSessions(data);
    };
    refresh();
    const unsub = subscribeToSessions(refresh);
    const poll = window.setInterval(refresh, 30_000);
    return () => { mounted = false; unsub(); clearInterval(poll); };
  }, []);

  // Group sessions by country (or city if available) → ping points
  const pings = useMemo<PingPoint[]>(() => {
    const map = new Map<string, PingPoint>();
    for (const s of sessions) {
      if (!s.lat && !s.lng) continue;
      const key = `${s.country}-${s.city}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        const [cx, cy] = project(s.lng, s.lat);
        map.set(key, { cx, cy, country: s.country, city: s.city, count: 1 });
      }
    }
    return Array.from(map.values());
  }, [sessions]);

  // Cycle active ping for tooltip
  useEffect(() => {
    if (pings.length === 0) return;
    const id = window.setInterval(() => {
      setActiveIdx((p) => (p + 1) % pings.length);
    }, 2200);
    return () => clearInterval(id);
  }, [pings.length]);

  const liveCount = sessions.length;
  const active = pings[activeIdx];

  return (
    <div className={['relative w-full flex flex-col', small ? '' : 'min-h-[220px]'].join(' ')}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2 px-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--admin-muted)]">
          Visiteurs · Monde
        </p>
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-[10px] font-bold text-emerald-600 tabular-nums">
            {liveCount} en direct
          </span>
        </div>
      </div>

      <div className={['relative flex-1 rounded-xl overflow-hidden bg-[var(--admin-hover)] border border-[var(--admin-border)]', small ? 'min-h-[140px]' : 'min-h-[180px]'].join(' ')}>
        <svg viewBox="0 0 1000 500" className="w-full h-full" preserveAspectRatio="xMidYMid meet" dir="ltr" style={{ direction: 'ltr' }}>
          <defs>
            <filter id="ping-glow"><feGaussianBlur stdDeviation="3" /></filter>
          </defs>
          {/* Graticule */}
          {[-60, -30, 0, 30, 60].map((lat) => {
            const y = (90 - lat) / 180 * 500;
            return <line key={`la${lat}`} x1={0} x2={1000} y1={y} y2={y} stroke="currentColor" className="text-[var(--admin-border)]" strokeWidth="0.5" strokeDasharray="4 8" />;
          })}
          {[-120, -60, 0, 60, 120].map((lng) => {
            const x = (lng + 180) / 360 * 1000;
            return <line key={`ln${lng}`} x1={x} x2={x} y1={0} y2={500} stroke="currentColor" className="text-[var(--admin-border)]" strokeWidth="0.5" strokeDasharray="4 8" />;
          })}
          {/* Continents */}
          {LAND_PATHS.map((d, i) => (
            <path key={i} d={d} fill="#FF9800" fillOpacity="0.18" stroke="#FF9800" strokeOpacity="0.32" strokeWidth="1" />
          ))}
          {/* Live pings */}
          {pings.map((p, i) => (
            <g key={`${p.country}-${p.city}-${i}`}>
              {i === activeIdx && (
                <circle cx={p.cx} cy={p.cy} r="14" fill="none" stroke="#FF9800" strokeWidth="1.5" strokeOpacity="0.6">
                  <animate attributeName="r" from="6" to="22" dur="1.5s" repeatCount="indefinite" />
                  <animate attributeName="stroke-opacity" from="0.8" to="0" dur="1.5s" repeatCount="indefinite" />
                </circle>
              )}
              <circle
                cx={p.cx} cy={p.cy}
                r={i === activeIdx ? 5 : 4}
                fill={i === activeIdx ? '#FF9800' : '#FFB74D'}
                stroke="white" strokeWidth="1.5" strokeOpacity="0.9"
              />
            </g>
          ))}
        </svg>

        {/* Empty state */}
        {pings.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-[11px] font-medium text-[var(--admin-muted)] bg-[var(--admin-surface)]/80 px-3 py-1 rounded-full">
              En attente de visiteurs…
            </p>
          </div>
        )}

        {/* Active tooltip */}
        {active && (
          <div
            className="absolute pointer-events-none z-10 px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-lg text-[10px] font-bold text-[var(--admin-text)] whitespace-nowrap"
            style={{ left: `${(active.cx / 1000) * 100}%`, top: `${(active.cy / 500) * 100}%`, transform: 'translate(-50%, -180%)' }}
          >
            {flagEmoji(active.country)} {active.city || active.country} · {active.count}
          </div>
        )}
      </div>

      {/* Top countries */}
      {!small && pings.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {pings.slice(0, 5).map((p, i) => (
            <span key={i} className="flex items-center gap-1 text-[9px] font-bold text-[var(--admin-muted)]">
              {flagEmoji(p.country)} {p.city || p.country}
              <span className="text-[var(--admin-text)] font-extrabold">{p.count}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
