import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Globe, Loader2, Save } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { fetchMarkets, setMarketEnabled, type Market } from '../data/markets';
import { useLocale } from '../contexts/LocaleContext';

export function MarketsPage() {
  const { t } = useLocale();
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    fetchMarkets().then((data) => { setMarkets(data); setLoading(false); });
  }, []);

  async function toggle(code: string) {
    const m = markets.find((x) => x.country_code === code);
    if (!m) return;
    const next = !m.enabled;
    setSaving(code);
    setMarkets((arr) => arr.map((x) => (x.country_code === code ? { ...x, enabled: next } : x)));
    await setMarketEnabled(code, next);
    setSaving(null);
  }

  const enabledCount = markets.filter((m) => m.enabled).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-[var(--admin-muted)]">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-sm font-medium">{t('common.loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link to="/admin/apps" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF9800] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Retour aux applications
      </Link>

      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-[#FF9800]/15 flex items-center justify-center">
          <Globe className="w-5 h-5 text-[#FF9800]" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">Marchés activés</h2>
          <p className="text-xs text-[var(--admin-muted)] font-medium">
            {enabledCount} sur {markets.length} pays · Géo-blocage automatique pour les autres.
          </p>
        </div>
      </div>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {markets.map((m) => (
            <button
              key={m.country_code}
              onClick={() => toggle(m.country_code)}
              disabled={saving === m.country_code}
              className={[
                'flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left',
                m.enabled
                  ? 'border-[#FF9800] bg-[#FF9800]/5 shadow-sm shadow-[#FF9800]/20'
                  : 'border-[var(--admin-border)] bg-[var(--admin-hover)] hover:border-[var(--admin-muted)]',
                saving === m.country_code ? 'opacity-50' : '',
              ].join(' ')}
            >
              <span className="text-3xl leading-none">{m.flag_emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-[var(--admin-text)] text-sm truncate">{m.country_name}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">{m.country_code}</p>
              </div>
              <span
                className={[
                  'w-9 h-5 rounded-full relative transition-colors',
                  m.enabled ? 'bg-[#FF9800]' : 'bg-[var(--admin-border)]',
                ].join(' ')}
              >
                <span
                  className={[
                    'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all',
                    m.enabled ? 'left-[18px]' : 'left-0.5',
                  ].join(' ')}
                />
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-blue-500" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-[var(--admin-text)] mb-1">Comment ça marche ?</p>
            <p className="text-xs text-[var(--admin-muted)] leading-relaxed">
              Chaque visiteur du store est géolocalisé via son IP. Si son pays n'est pas dans la liste activée,
              il verra une page « Boutique non disponible dans votre région ». Les filtres de Statistiques affichent
              également uniquement les marchés activés.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
