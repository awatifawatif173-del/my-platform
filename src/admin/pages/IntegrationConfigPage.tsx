import { useEffect, useState, ReactNode } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import {
  fetchIntegration, saveIntegration, deleteIntegration, pixelEntries,
  type IntegrationProvider, type IntegrationConfig, type PixelEntry,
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
          const cfg = integ.config ?? {};
          // Migrate a legacy single pixel into the multi-pixel array so the
          // editor always works with one list.
          if (!Array.isArray(cfg.pixels) && cfg.pixel_id) cfg.pixels = pixelEntries(cfg);
          setConfig(cfg);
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

  // ── Multi-pixel management ──────────────────────────────────
  const pixels: PixelEntry[] = config.pixels ?? [];
  function setPixels(next: PixelEntry[]) {
    // The list is now the single source of truth — drop the legacy single-pixel
    // fields so the storefront never injects a pixel twice.
    setConfig((c) => ({ ...c, pixels: next, pixel_id: undefined, access_token: undefined, ad_account: undefined }));
  }
  function addPixel() { setPixels([...pixels, { id: '', token: '', label: '', enabled: true }]); }
  function updatePixel(i: number, patch: Partial<PixelEntry>) {
    setPixels(pixels.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  }
  function removePixel(i: number) { setPixels(pixels.filter((_, j) => j !== i)); }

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
  const isGoogle = provKey === 'google_ads';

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

      {/* Pixel-specific fields — one entry per ad account, all fire Lead+Purchase */}
      {isPixel && (
        <Card>
          <div className="flex items-start justify-between gap-3 mb-1">
            <div>
              <h3 className="text-sm font-extrabold text-[var(--admin-text)]">
                {isGoogle ? 'Google Ads — Conversions & Remarketing' : 'Pixels & Conversions API'}
              </h3>
              <p className="text-xs text-[var(--admin-muted)] mt-0.5">
                {isGoogle ? (
                  <>Ajoutez un compte par <span className="font-bold">ID de conversion (AW-…)</span>. Le remarketing
                  et les vues de page sont automatiques ; renseignez un <span className="font-bold">libellé de
                  conversion</span> pour compter les commandes.</>
                ) : (
                  <>Ajoutez un pixel par compte publicitaire. Chaque pixel reçoit automatiquement
                  les événements <span className="font-bold">Lead</span> et <span className="font-bold">Purchase</span>.</>
                )}
              </p>
            </div>
            <button
              onClick={addPixel}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#FF9800]/10 text-[#FF9800] hover:bg-[#FF9800]/20 transition"
            >
              <Plus className="w-3.5 h-3.5" /> {isGoogle ? 'Ajouter un compte' : 'Ajouter un pixel'}
            </button>
          </div>

          {isGoogle && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <span className="text-base leading-none">⚠️</span>
              <p className="text-[11px] leading-relaxed text-[var(--admin-text-soft)]">
                <span className="font-extrabold">Éviter la suspension :</span> Google peut bloquer un compte si son
                robot voit une page différente de tes visiteurs. Si tu fais de la pub vers un pays géo-bloqué, ce
                blocage ressemble à du « cloaking ». Annonce uniquement vers des marchés <span className="font-bold">activés</span>,
                garde une page propre (contact, politique de retour, prix dans la bonne devise) et le tag se déclenche normalement.
              </p>
            </div>
          )}

          {pixels.length === 0 ? (
            <button
              onClick={addPixel}
              className="mt-3 w-full border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 rounded-xl py-6 text-center transition-colors"
            >
              <Plus className="w-6 h-6 mx-auto text-[var(--admin-muted)] mb-1" />
              <span className="text-xs font-bold text-[var(--admin-text-soft)]">{isGoogle ? 'Ajouter votre premier compte' : 'Ajouter votre premier pixel'}</span>
            </button>
          ) : (
            <div className="space-y-3 mt-3">
              {pixels.map((p, i) => (
                <div key={i} className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-input)] p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">
                      {isGoogle ? 'Compte' : 'Pixel'} #{i + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <span className="text-[10px] font-bold text-[var(--admin-text-soft)]">{p.enabled === false ? 'Off' : 'On'}</span>
                        <span
                          onClick={() => updatePixel(i, { enabled: p.enabled === false })}
                          className={['w-9 h-5 rounded-full relative transition-colors', p.enabled === false ? 'bg-[var(--admin-border)]' : 'bg-[#FF9800]'].join(' ')}
                        >
                          <span className={['absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all', p.enabled === false ? 'left-0.5' : 'left-[18px]'].join(' ')} />
                        </span>
                      </label>
                      <button
                        onClick={() => removePixel(i)}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition"
                        title="Retirer ce pixel"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <Field label="Nom du compte publicitaire">
                    <input
                      type="text"
                      value={p.label ?? ''}
                      onChange={(e) => updatePixel(i, { label: e.target.value })}
                      placeholder="Compte ads #1"
                      className="admin-input"
                    />
                  </Field>

                  <Field label={isGoogle ? 'ID de conversion (AW-…)' : 'Pixel ID'}>
                    <input
                      type="text"
                      value={p.id}
                      onChange={(e) => updatePixel(i, { id: e.target.value })}
                      placeholder={isGoogle ? 'AW-123456789' : '123456789012345'}
                      className="admin-input"
                    />
                  </Field>

                  {isGoogle ? (
                    <>
                      <Field label="Libellé de conversion — Achat / Commande">
                        <input
                          type="text"
                          value={p.purchaseLabel ?? ''}
                          onChange={(e) => updatePixel(i, { purchaseLabel: e.target.value })}
                          placeholder="AbCdEfGhIjk-1234"
                          className="admin-input"
                        />
                        <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                          La partie après le « / » dans <span className="font-mono">send_to: AW-123/<b>LIBELLÉ</b></span> — déclenché à chaque commande.
                        </p>
                      </Field>
                      <Field label="Libellé de conversion — Lead (optionnel)">
                        <input
                          type="text"
                          value={p.leadLabel ?? ''}
                          onChange={(e) => updatePixel(i, { leadLabel: e.target.value })}
                          placeholder="ZyXwVuTsRq-5678"
                          className="admin-input"
                        />
                        <p className="text-[10px] text-[var(--admin-muted)] mt-1">
                          Pour le COD : si tu comptes l'envoi du formulaire comme conversion « Lead » plutôt que « Achat ».
                        </p>
                      </Field>
                    </>
                  ) : (
                    <Field label="Access Token (Conversions API)">
                      <input
                        type="password"
                        value={p.token ?? ''}
                        onChange={(e) => updatePixel(i, { token: e.target.value })}
                        placeholder="EAAxxxxx…"
                        className="admin-input"
                      />
                      <p className="text-[10px] text-[var(--admin-muted)] mt-1">Optionnel — pour le tracking serveur (Conversions API).</p>
                    </Field>
                  )}
                </div>
              ))}
            </div>
          )}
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
