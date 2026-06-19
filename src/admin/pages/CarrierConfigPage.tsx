import { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2, Check, Eye, EyeOff, AlertTriangle, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useLocale } from '../contexts/LocaleContext';
import { SELLERS } from '../../lib/sellers';
import { getCarrier } from '../../lib/carriers';
import {
  fetchAppCredentials, upsertAppCredential, deleteAppCredential,
  type AppCredential,
} from '../data/appsIntegrations';

interface RowState {
  api_key: string;
  api_secret: string;
  is_active: boolean;
  existing: boolean;
  show: boolean;
  saving: boolean;
  saved: boolean;
}

const emptyRow = (): RowState => ({ api_key: '', api_secret: '', is_active: true, existing: false, show: false, saving: false, saved: false });

/**
 * Generic credentials page for ANY shipping/COD carrier (cod_in_africa, codpay,
 * shipcod, boxleo, codzos, ml_ship_africa, avolship). One API key/secret + active
 * toggle per seller_tag (us/hamza). Drives the direct /api/cod-sync push.
 */
export function CarrierConfigPage() {
  const { t } = useLocale();
  const { slug } = useParams<{ slug: string }>();
  const provider = getCarrier(slug);

  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [rows, setRows] = useState<Record<string, RowState>>(() =>
    Object.fromEntries(SELLERS.map((s) => [s.id, emptyRow()])),
  );

  useEffect(() => {
    if (!provider) return;
    let cancelled = false;
    setLoading(true);
    fetchAppCredentials(provider.slug).then((creds: AppCredential[]) => {
      if (cancelled) return;
      setRows(() => {
        const next: Record<string, RowState> = {};
        for (const s of SELLERS) {
          const found = creds.find((c) => c.seller_tag === s.id);
          next[s.id] = found
            ? { api_key: found.api_key, api_secret: found.api_secret, is_active: found.is_active, existing: true, show: false, saving: false, saved: false }
            : emptyRow();
        }
        return next;
      });
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [provider]);

  if (!provider) return <Navigate to="/admin/apps" replace />;

  const needsSecret = provider.needsSecret;

  function patch(sellerId: string, p: Partial<RowState>) {
    setRows((r) => ({ ...r, [sellerId]: { ...r[sellerId], ...p } }));
  }

  async function save(sellerId: string) {
    const row = rows[sellerId];
    if (!row.api_key.trim() || (needsSecret && !row.api_secret.trim())) return;
    patch(sellerId, { saving: true, saved: false });
    const res = await upsertAppCredential({
      app_slug: provider!.slug,
      seller_tag: sellerId,
      api_key: row.api_key,
      api_secret: needsSecret ? row.api_secret : (row.api_secret || row.api_key),
      is_active: row.is_active,
    });
    if (res.error === 'TABLE_MISSING') setTableMissing(true);
    patch(sellerId, { saving: false, saved: res.ok, existing: res.ok || row.existing });
    if (res.ok) setTimeout(() => patch(sellerId, { saved: false }), 1800);
  }

  async function remove(sellerId: string) {
    const creds = await fetchAppCredentials(provider!.slug);
    const found = creds.find((c) => c.seller_tag === sellerId);
    if (found) await deleteAppCredential(found.id);
    patch(sellerId, emptyRow());
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <Link to="/admin/apps" className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition">
        <ArrowLeft className="w-4 h-4" /> {t('apps.cod.back')}
      </Link>

      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm" style={{ backgroundColor: provider.color + '20', color: provider.color }}>
          {provider.icon}
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{provider.name}</h2>
          <p className="text-xs text-[var(--admin-muted)] font-medium">{t('apps.carrier.subtitle')}</p>
        </div>
      </div>

      <Card className="border-[color:var(--admin-border)]" style={{ background: `linear-gradient(135deg, ${provider.color}14, transparent)` }}>
        <p className="text-sm text-[var(--admin-text-soft)] leading-relaxed">
          {t('apps.carrier.desc')} {provider.hint ? <span className="text-[var(--admin-muted)]">· {provider.hint}</span> : null}
        </p>
      </Card>

      {provider.todo && (
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-700 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t('apps.carrier.todo')}</span>
        </div>
      )}

      {tableMissing && (
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-700 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t('apps.cod.tableMissing')}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 gap-3 text-[var(--admin-muted)]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm font-medium">{t('common.loading')}</span>
        </div>
      ) : (
        <div className="space-y-4">
          {SELLERS.map((s) => {
            const row = rows[s.id];
            return (
              <Card key={s.id} className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl leading-none">{s.emoji}</span>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-sm text-[var(--admin-text)] truncate">{t('apps.cod.seller')} · {s.label}</h3>
                      <p className="text-[10px] font-mono text-[var(--admin-muted)]">seller_tag: {s.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-bold text-[var(--admin-muted)]">{t('apps.cod.active')}</span>
                    <span
                      role="switch"
                      aria-checked={row.is_active}
                      onClick={() => patch(s.id, { is_active: !row.is_active })}
                      className={['w-10 h-5 rounded-full relative cursor-pointer transition-colors', row.is_active ? 'bg-emerald-500' : 'bg-[var(--admin-border)]'].join(' ')}
                    >
                      <span className={['absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all', row.is_active ? 'left-[22px]' : 'left-0.5'].join(' ')} />
                    </span>
                  </div>
                </div>

                <div className={needsSecret ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3'}>
                  <label className="block">
                    <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{needsSecret ? t('apps.cod.apiKey') : t('apps.carrier.apiToken')}</span>
                    <div className="relative">
                      <KeyRound className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
                      <input
                        type="text"
                        value={row.api_key}
                        onChange={(e) => patch(s.id, { api_key: e.target.value, saved: false })}
                        placeholder={needsSecret ? 'API Key' : 'api_token'}
                        className="admin-input pl-8 font-mono text-xs"
                        autoComplete="off"
                      />
                    </div>
                  </label>
                  {needsSecret && (
                    <label className="block">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{t('apps.cod.apiSecret')}</span>
                      <div className="relative">
                        <input
                          type={row.show ? 'text' : 'password'}
                          value={row.api_secret}
                          onChange={(e) => patch(s.id, { api_secret: e.target.value, saved: false })}
                          placeholder="API Secret"
                          className="admin-input pr-9 font-mono text-xs"
                          autoComplete="off"
                        />
                        <button
                          type="button"
                          onClick={() => patch(s.id, { show: !row.show })}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                          aria-label={row.show ? 'Hide' : 'Show'}
                        >
                          {row.show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </label>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {row.existing ? (
                    <button onClick={() => remove(s.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition">
                      <Trash2 className="w-3.5 h-3.5" /> {t('apps.cod.delete')}
                    </button>
                  ) : <span />}
                  <button
                    onClick={() => save(s.id)}
                    disabled={row.saving || !row.api_key.trim() || (needsSecret && !row.api_secret.trim())}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-extrabold text-white shadow-md hover:opacity-90 disabled:opacity-50 active:scale-95 transition"
                    style={{ background: `linear-gradient(135deg, ${provider.color}, ${provider.color}cc)` }}
                  >
                    {row.saving ? <Loader2 className="w-4 h-4 animate-spin" /> : row.saved ? <Check className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
                    {row.saving ? t('apps.cod.saving') : row.saved ? t('apps.cod.saved') : t('apps.cod.save')}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-[var(--admin-muted)] leading-relaxed">🔒 {t('apps.cod.security')}</p>
    </div>
  );
}
