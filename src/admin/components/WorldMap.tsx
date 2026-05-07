import { useEffect, useState } from 'react';

interface VisitorPing {
  id: number;
  cx: number; // SVG x (0-1000)
  cy: number; // SVG y (0-500)
  city: string;
  country: string;
  count: number;
}

// lng/lat → SVG x/y in 1000×500 viewBox (Mercator-ish equirectangular)
function ll(lng: number, lat: number): [number, number] {
  return [(lng + 180) / 360 * 1000, (90 - lat) / 180 * 500];
}

const CITY_PINGS: Omit<VisitorPing, 'id'>[] = [
  { cx: ll(-7.59, 33.57)[0], cy: ll(-7.59, 33.57)[1], city: 'Casablanca', country: 'MA', count: 48 },
  { cx: ll(-17.47, 14.72)[0], cy: ll(-17.47, 14.72)[1], city: 'Dakar', country: 'SN', count: 31 },
  { cx: ll(2.35, 48.85)[0], cy: ll(2.35, 48.85)[1], city: 'Paris', country: 'FR', count: 22 },
  { cx: ll(-0.12, 51.5)[0], cy: ll(-0.12, 51.5)[1], city: 'London', country: 'GB', count: 14 },
  { cx: ll(3.38, 6.52)[0], cy: ll(3.38, 6.52)[1], city: 'Lagos', country: 'NG', count: 19 },
  { cx: ll(31.23, 30.05)[0], cy: ll(31.23, 30.05)[1], city: 'Cairo', country: 'EG', count: 27 },
  { cx: ll(-74.0, 40.71)[0], cy: ll(-74.0, 40.71)[1], city: 'New York', country: 'US', count: 8 },
  { cx: ll(36.82, -1.28)[0], cy: ll(36.82, -1.28)[1], city: 'Nairobi', country: 'KE', count: 12 },
  { cx: ll(2.17, 6.37)[0], cy: ll(2.17, 6.37)[1], city: 'Cotonou', country: 'BJ', count: 9 },
  { cx: ll(-5.36, 5.35)[0], cy: ll(-5.36, 5.35)[1], city: 'Abidjan', country: 'CI', count: 17 },
  { cx: ll(13.45, 12.37)[0], cy: ll(13.45, 12.37)[1], city: 'Niamey', country: 'NE', count: 6 },
  { cx: ll(-1.67, 12.37)[0], cy: ll(-1.67, 12.37)[1], city: 'Ouagadougou', country: 'BF', count: 11 },
];

// Simplified continent SVG paths (1000×500 equirectangular viewBox)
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
  // UK & Ireland (simplified dot)
  'M 478 105 L 490 102 L 498 108 L 488 115 L 478 112 Z',
  // Scandinavia (simplified)
  'M 520 72 L 542 68 L 558 78 L 552 98 L 535 105 L 520 100 Z',
  // Africa
  'M 448 155 L 478 148 L 510 152 L 548 145 L 572 155 L 618 162 L 642 175 L 652 200 L 648 232 L 632 252 L 615 288 L 602 318 L 578 342 L 548 360 L 512 358 L 482 338 L 462 305 L 448 278 L 440 248 L 442 220 L 450 195 Z',
  // Madagascar
  'M 620 295 L 635 285 L 645 300 L 638 328 L 622 322 Z',
  // Middle East / Arabian Peninsula
  'M 595 162 L 628 162 L 658 178 L 668 205 L 652 232 L 632 252 L 618 245 L 608 222 L 598 198 Z',
  // Asia (large landmass, simplified)
  'M 558 108 L 625 88 L 700 78 L 780 72 L 862 78 L 922 95 L 938 128 L 935 168 L 912 205 L 882 225 L 852 235 L 812 248 L 778 262 L 748 272 L 722 268 L 698 252 L 672 245 L 645 238 L 622 248 L 608 222 L 595 198 L 578 165 L 555 152 L 548 132 L 555 118 Z',
  // India
  'M 658 178 L 692 178 L 712 198 L 718 228 L 702 258 L 678 272 L 658 252 L 648 232 L 652 205 Z',
  // Southeast Asia / Indonesia (simplified)
  'M 778 262 L 812 248 L 838 268 L 842 295 L 820 305 L 795 292 Z',
  // Japan (simplified)
  'M 892 132 L 908 128 L 918 142 L 905 155 L 892 148 Z',
  // Australia
  'M 802 280 L 872 272 L 922 285 L 938 338 L 898 362 L 835 358 L 800 335 L 792 308 Z',
  // New Zealand (simplified)
  'M 948 358 L 958 348 L 968 368 L 958 380 L 948 372 Z',
  // Antarctica
  'M 50 468 L 950 468 L 970 490 L 30 490 Z',
];

export function WorldMap({ live }: { live: number }) {
  const [activePing, setActivePing] = useState<number>(0);
  const [pings, setPings] = useState<VisitorPing[]>(
    CITY_PINGS.map((p, i) => ({ ...p, id: i })),
  );

  // Randomly boost ping counts to simulate live visitors
  useEffect(() => {
    const id = setInterval(() => {
      const idx = Math.floor(Math.random() * pings.length);
      setPings((prev) =>
        prev.map((p, i) =>
          i === idx ? { ...p, count: Math.max(1, p.count + Math.round((Math.random() - 0.3) * 3)) } : p,
        ),
      );
      setActivePing((prev) => (prev + 1) % pings.length);
    }, 2200);
    return () => clearInterval(id);
  }, [pings.length]);

  return (
    <div className="relative w-full h-full min-h-[220px] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-2 px-1">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--admin-muted)]">Visiteurs · Monde</p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-[10px] font-bold text-emerald-600 tabular-nums">{live} en direct</span>
        </div>
      </div>

      {/* Map SVG */}
      <div className="relative flex-1 rounded-xl overflow-hidden bg-[var(--admin-hover)] border border-[var(--admin-border)]">
        <svg
          viewBox="0 0 1000 500"
          className="w-full h-full"
          preserveAspectRatio="xMidYMid meet"
          style={{ minHeight: 180 }}
        >
          <defs>
            <radialGradient id="map-bg" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#1e293b" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.05" />
            </radialGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ocean background */}
          <rect width="1000" height="500" fill="currentColor" className="text-[var(--admin-hover)]" />

          {/* Graticule (lat/lng grid) */}
          {[-60, -30, 0, 30, 60].map((lat) => {
            const y = (90 - lat) / 180 * 500;
            return <line key={`lat${lat}`} x1={0} x2={1000} y1={y} y2={y} stroke="currentColor" className="text-[var(--admin-border)]" strokeWidth="0.5" strokeDasharray="4 8" />;
          })}
          {[-120, -60, 0, 60, 120].map((lng) => {
            const x = (lng + 180) / 360 * 1000;
            return <line key={`lng${lng}`} x1={x} x2={x} y1={0} y2={500} stroke="currentColor" className="text-[var(--admin-border)]" strokeWidth="0.5" strokeDasharray="4 8" />;
          })}

          {/* Land masses */}
          {LAND_PATHS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="#FF9800"
              fillOpacity="0.2"
              stroke="#FF9800"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
          ))}

          {/* Visitor pings */}
          {pings.map((p, i) => (
            <g key={p.id} filter={i === activePing ? 'url(#glow)' : undefined}>
              {/* Ping ring */}
              {i === activePing && (
                <circle cx={p.cx} cy={p.cy} r="14" fill="none" stroke="#FF9800" strokeWidth="1.5" strokeOpacity="0.6">
                  <animate attributeName="r" from="6" to="22" dur="1.5s" repeatCount="indefinite" />
                  <animate attributeName="stroke-opacity" from="0.8" to="0" dur="1.5s" repeatCount="indefinite" />
                </circle>
              )}
              {/* Dot */}
              <circle
                cx={p.cx}
                cy={p.cy}
                r={i === activePing ? 5 : 4}
                fill={i === activePing ? '#FF9800' : '#FFB74D'}
                stroke="white"
                strokeWidth="1.5"
                strokeOpacity="0.9"
              />
            </g>
          ))}
        </svg>

        {/* Active city tooltip */}
        {pings[activePing] && (
          <div
            className="absolute pointer-events-none z-10 px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-lg text-[10px] font-bold text-[var(--admin-text)] whitespace-nowrap transition-all"
            style={{
              left: `${(pings[activePing].cx / 1000) * 100}%`,
              top: `${(pings[activePing].cy / 500) * 100}%`,
              transform: 'translate(-50%, -180%)',
            }}
          >
            📍 {pings[activePing].city} · {pings[activePing].count}
          </div>
        )}
      </div>

      {/* Top cities legend */}
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        {pings.slice(0, 5).map((p) => (
          <span key={p.id} className="flex items-center gap-1 text-[9px] font-bold text-[var(--admin-muted)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF9800]" />
            {p.city}
            <span className="text-[var(--admin-text)] font-extrabold">{p.count}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
