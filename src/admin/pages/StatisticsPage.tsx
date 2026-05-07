import { useState } from 'react';
import { Filter, Globe, Package, Calendar, Smartphone, Monitor, Tablet, Clock } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Sparkline } from '../components/ui/Sparkline';
import { MOCK_PRODUCTS } from '../data/mock';

const DATE_OPTIONS = ['Aujourd\'hui', 'Hier', 'Ce mois', 'Le mois dernier', 'Cette année'];
const MARKETS = ['Tous les marchés', 'Maroc', 'Sénégal', 'Côte d\'Ivoire', 'France'];

export function StatisticsPage() {
  const [date, setDate] = useState('Ce mois');
  const [market, setMarket] = useState(MARKETS[0]);
  const [product, setProduct] = useState('Tous les produits');

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <Card padded={false}>
        <div className="p-4 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--admin-muted)] mr-2">
            <Filter className="w-3.5 h-3.5" /> Filtres
          </div>
          <FilterSelect icon={<Globe className="w-3.5 h-3.5" />} value={market} onChange={setMarket} options={MARKETS} />
          <FilterSelect
            icon={<Package className="w-3.5 h-3.5" />}
            value={product}
            onChange={setProduct}
            options={['Tous les produits', ...MOCK_PRODUCTS.map((p) => p.name)]}
          />
          <FilterSelect icon={<Calendar className="w-3.5 h-3.5" />} value={date} onChange={setDate} options={DATE_OPTIONS} />
          <button className="ml-auto px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FF9800] text-white hover:bg-[#E68A00] active:scale-95 transition shadow-sm shadow-[#FF9800]/30">
            Appliquer
          </button>
        </div>
      </Card>

      {/* Top metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Vues totales', value: '48 921', accent: '#6366F1' },
          { label: 'Commandes', value: '1 247', accent: '#10B981' },
          { label: 'Ventes', value: '8.2M FCFA', accent: '#FF9800' },
          { label: 'Conversion', value: '7.21%', accent: '#F59E0B' },
        ].map((m) => (
          <Card key={m.label}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{m.label}</p>
            <p className="text-2xl font-extrabold text-[var(--admin-text)] mt-1 tracking-tight tabular-nums">{m.value}</p>
            <Sparkline
              data={Array.from({ length: 14 }).map((_, i) => 10 + i * 1.5 + Math.random() * 4)}
              color={m.accent}
              width={200}
              height={36}
            />
          </Card>
        ))}
      </div>

      {/* Traffic sources & devices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Sources de trafic</p>
          <h3 className="font-extrabold text-[var(--admin-text)] text-base">Tracking commandes</h3>
          <ul className="mt-4 space-y-3">
            {[
              { name: 'Meta (Facebook/Instagram)', pct: 48, count: 598, color: '#1877F2' },
              { name: 'TikTok Ads', pct: 28, count: 349, color: '#FE2C55' },
              { name: 'Google Ads', pct: 14, count: 175, color: '#4285F4' },
              { name: 'Direct & Organic', pct: 10, count: 125, color: '#10B981' },
            ].map((row) => (
              <li key={row.name}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-[var(--admin-text)]">{row.name}</span>
                  <span className="font-bold text-[var(--admin-muted)] tabular-nums">{row.count} · {row.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--admin-hover)] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${row.pct}%`, backgroundColor: row.color }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Appareils</p>
          <h3 className="font-extrabold text-[var(--admin-text)] text-base">Devices analytics</h3>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <DeviceTile icon={<Smartphone className="w-5 h-5" />} label="Mobile" pct={72} count="894" />
            <DeviceTile icon={<Monitor className="w-5 h-5" />} label="Desktop" pct={21} count="261" />
            <DeviceTile icon={<Tablet className="w-5 h-5" />} label="Tablet" pct={7} count="92" />
          </div>
        </Card>
      </div>

      {/* Time analytics */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Analyse horaire</p>
            <h3 className="font-extrabold text-[var(--admin-text)] text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FF9800]" />
              Quand vos clients commandent
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-1 sm:gap-1.5">
          {Array.from({ length: 24 }).map((_, h) => {
            const value = Math.round(20 + Math.sin((h - 8) / 3) * 40 + Math.random() * 20);
            const max = 70;
            return (
              <div key={h} className="flex flex-col items-center gap-1">
                <div className="w-full h-24 bg-[var(--admin-hover)] rounded-md flex items-end overflow-hidden">
                  <div
                    className="w-full rounded-md bg-gradient-to-t from-[#FF9800] to-[#FFB74D]"
                    style={{ height: `${Math.min(100, (value / max) * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] font-bold text-[var(--admin-muted)] tabular-nums">{h}h</span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function FilterSelect({ icon, value, onChange, options }: { icon: React.ReactNode; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer hover:border-[#FF9800]/40 transition">
      <span className="text-[var(--admin-muted)]">{icon}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent outline-none cursor-pointer text-[var(--admin-text)]"
      >
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function DeviceTile({ icon, label, pct, count }: { icon: React.ReactNode; label: string; pct: number; count: string }) {
  return (
    <div className="rounded-xl bg-[var(--admin-hover)] p-3 text-center">
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FF9800]/15 text-[#FF9800] mb-2">{icon}</span>
      <p className="text-xs font-bold text-[var(--admin-text)]">{label}</p>
      <p className="text-lg font-extrabold text-[var(--admin-text)] mt-0.5 tabular-nums">{pct}%</p>
      <p className="text-[10px] font-medium text-[var(--admin-muted)]">{count} commandes</p>
    </div>
  );
}
