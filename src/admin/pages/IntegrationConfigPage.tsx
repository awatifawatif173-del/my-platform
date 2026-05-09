import { useEffect, useState, ReactNode } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Save, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import {
  fetchIntegration, saveIntegration, deleteIntegration,
  type IntegrationProvider, type IntegrationConfig,
} from '../data/integrations';
import { fetchEnabledMarkets, type Market } from '../data/markets';
import { useLocale } from '../contexts/LocaleContext';

const PROVIDER_META: Record<IntegrationProvider, { name: string; logoUrl: string; color: string; desc: string }> = {
  meta_pixel:     { name: 'Meta Pixel',         logoUrl: 'https://cdn.simpleicons.org/meta/1877F2',          color: '#1877F2', desc: 'Suivi des conversions Facebook & Instagram + Conversions API.' },
  tiktok_pixel:   { name: 'TikTok Pixel',       logoUrl: 'https://cdn.simpleicons.org/tiktok/000000',        color: '#000000', desc: 'Pixel TikTok Ads + Events API serveur.' },
  snapchat_pixel: { name: 'Snapchat Pixel',     logoUrl: 'https://cdn.simpleicons.org/snapchat/FFFC00',      color: '#FFFC00', desc: 'Suivi Snapchat Ads.' },
  google_ads:     { name: 'Google Ads',         logoUrl: 'https://cdn.simpleicons.org/googleads/4285F4',     color: '#4285F4', desc: 'Conversions & remarketing Google.' },
  whatsapp:       { name: 'WhatsApp Business',  logoUrl: 'https://cdn.simpleicons.org/whatsapp/25D366',      color: '#25D366', desc: 'API WhatsApp pour confirmations & notifications.' },
  google_sheets:  { name: 'Google Sheets',      logoUrl: 'https://cdn.simpleicons.org/googlesheets/0F9D58',  color: '#0F9D58', desc: 'Export automatique des commandes vers Google Sheets.' },
};

export function IntegrationConfigPage() {
  const { t } = useLocale();
  const { provider } = useParams<{ provider: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<IntegrationConfig>({});
  const [enabled, setEnabled] = useState(false);
  const [markets, setMarkets] = useState<Market[]>([]);

  const provKey = provider as IntegrationProvider;
  const meta = PROVIDER_META[provKey];

  useEffect(() => {
    if (!meta) { navigate('/admin/apps'); return; }
    Promise.all([fetchIntegration(provKey), fetchEnabledMarkets()])
      .then(([integ, mkts]) => {
        if (integ) {
          setConfig(integ.config ?? {});
          setEnabled(integ.enabled);
        }
        setMarkets(mkts);
        setLoading(false);
      })
      .catch((e) => {
        console.error('[IntegrationConfigPage] load error:', e);
        setLoading(false);
      });
  }, [provKey, meta, navigate]);

  async function handleSave() {
    setSaving(true);
    await saveIntegration(provKey, config, enabled);
    setSaving(false);
  }

  async function handleDelete() {
    if (!confirm("Supprimer cette intégration ? Les pixels arrêteront de se déclencher dans le store.")) return;
    await deleteIntegration(provKey);
    navigate('/admin/apps');
  }

  function update<K extends keyof IntegrationConfig>(key: K, value: IntegrationConfig[K]) {
    setConfig((c) => ({ ...c, [key]: value }));
  }

  function toggleMarket(code: string) {
    const current = config.markets ?? [];
    update('markets', current.includes(code) ? current.filter((c) => c !== code) : [...current, code]);
  }

  if (!meta) return null;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-[var(--admin-muted)]">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-sm font-medium">{t('common.loading')}</span>
      </div>
    );
  }

  const isPixel = provKey === 'meta_pixel' || provKey === 'tiktok_pixel' || provKey === 'snapchat_pixel' || provKey === 'google_ads';

  return (
    <div className="space-y-5">
      <Link to="/admin/apps" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF9800] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Retour aux applications
      </Link>

      <div className="flex items-center gap-3">
        <span
          className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-md"
          style={{ backgroundColor: meta.color + '20' }}
        >
          <img src={meta.logoUrl} alt={meta.name} className="w-7 h-7 object-contain" />
        </span>
        <div className="flex-1">
          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{meta.name}</h2>
          <p className="text-xs text-[var(--admin-muted)] font-medium">{meta.desc}</p>
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <span className="text-xs font-bold text-[var(--admin-text-soft)]">
            {enabled ? 'Activé' : 'Désactivé'}
          </span>
          <span
            onClick={() => setEnabled(!enabled)}
            className={[
              'w-11 h-6 rounded-full relative transition-colors',
              enabled ? 'bg-[#FF9800]' : 'bg-[var(--admin-border)]',
            ].join(' ')}
          >
            <span
              className={[
                'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all',
                enabled ? 'left-[22px]' : 'left-0.5',
              ].join(' ')}
            />
          </span>
        </label>
      </div>

      {/* Pixel-specific fields */}
      {isPixel && (
        <Card>
          <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-1">Configuration Pixel</h3>
          <p className="text-xs text-[var(--admin-muted)] mb-4">
            Renseignez votre Pixel ID et l'Access Token (Conversions API serveur).
          </p>

          <div className="space-y-3">
            <Field label="Nom du compte publicitaire">
              <input
                type="text"
                value={config.ad_account ?? ''}
                onChange={(e) => update('ad_account', e.target.value)}
                placeholder="Mon compte ads"
                className="admin-input"
              />
            </Field>

            <Field label="Pixel ID">
              <input
                type="text"
                value={config.pixel_id ?? ''}
                onChange={(e) => update('pixel_id', e.target.value)}
                placeholder="123456789012345"
                className="admin-input"
              />
            </Field>

            <Field label="Access Token (Conversions API)">
              <input
                type="password"
                value={config.access_token ?? ''}
                onChange={(e) => update('access_token', e.target.value)}
                placeholder="EAAxxxxx…"
                className="admin-input"
              />
              <p className="text-[10px] text-[var(--admin-muted)] mt-1">Optionnel — uniquement pour le tracking serveur.</p>
            </Field>

            <Field label="Type d'événement de conversion">
              <div className="flex flex-wrap gap-2">
                {(['Lead', 'Purchase', 'AddToCart', 'ViewContent', 'CompleteRegistration'] as const).map((ev) => (
                  <button
                    key={ev}
                    onClick={() => update('event_type', ev)}
                    className={[
                      'px-3 py-1.5 rounded-lg text-xs font-bold transition-all border',
                      config.event_type === ev
                        ? 'border-[#FF9800] bg-[#FF9800]/10 text-[#FF9800]'
                        : 'border-[var(--admin-border)] text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)]',
                    ].join(' ')}
                  >
                    {ev}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </Card>
      )}

      {/* WhatsApp / Google Sheets — different fields */}
      {provKey === 'whatsapp' && (
        <Card>
          <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-1">WhatsApp Business API</h3>
          <div className="space-y-3 mt-4">
            <Field label="Numéro WhatsApp Business">
              <input
                type="tel"
                value={config.phone_number ?? ''}
                onChange={(e) => update('phone_number', e.target.value)}
                placeholder="+212 6 00 00 00 00"
                className="admin-input"
              />
            </Field>
            <Field label="API Token">
              <input
                type="password"
                value={config.api_key ?? ''}
                onChange={(e) => update('api_key', e.target.value)}
                placeholder="EAAxxxxx…"
                className="admin-input"
              />
            </Field>
          </div>
        </Card>
      )}

      {provKey === 'google_sheets' && (
        <Card>
          <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-1">Google Sheets</h3>
          <div className="space-y-3 mt-4">
            <Field label="ID du Spreadsheet">
              <input
                type="text"
                value={config.spreadsheet_id ?? ''}
                onChange={(e) => update('spreadsheet_id', e.target.value)}
                placeholder="1aBcDeFg…"
                className="admin-input"
              />
            </Field>
          </div>
        </Card>
      )}

      {/* Markets restriction */}
      <Card>
        <h3 className="text-sm font-extrabold text-[var(--admin-text)] mb-1">Marchés concernés</h3>
        <p className="text-xs text-[var(--admin-muted)] mb-4">
          Cochez les marchés où le pixel doit se déclencher. Vide = tous les marchés activés.
        </p>
        <div className="flex flex-wrap gap-2">
          {markets.map((m) => {
            const active = (config.markets ?? []).includes(m.country_code);
            return (
              <button
                key={m.country_code}
                onClick={() => toggleMarket(m.country_code)}
                className={[
                  'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all border',
                  active
                    ? 'border-[#FF9800] bg-[#FF9800]/10 text-[#FF9800]'
                    : 'border-[var(--admin-border)] text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)]',
                ].join(' ')}
              >
                <span className="text-base leading-none">{m.flag_emoji}</span>
                {m.country_name}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={handleDelete}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition"
        >
          <Trash2 className="w-4 h-4" /> Supprimer l'intégration
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] disabled:opacity-70 active:scale-95 transition"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Sauvegarde…' : 'Enregistrer'}
        </button>
      </div>

      <style>{`.admin-input { width: 100%; padding: 0.625rem 0.875rem; border-radius: 0.75rem; background: var(--admin-input); border: 1px solid var(--admin-border); color: var(--admin-text); font-size: 0.875rem; outline: none; transition: border-color 0.15s; } .admin-input:focus { border-color: rgba(255,152,0,0.5); box-shadow: 0 0 0 4px rgba(255,152,0,0.12); }`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{label}</span>
      {children}
    </label>
  );
}
