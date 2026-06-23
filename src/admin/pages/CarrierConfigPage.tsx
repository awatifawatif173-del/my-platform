import { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2, Check, Eye, EyeOff, AlertTriangle, Trash2, Send, RefreshCw } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useLocale } from '../contexts/LocaleContext';
import { SELLERS } from '../../lib/sellers';
import { getCarrier } from '../../lib/carriers';
import { publicSupabaseCreds } from '../../lib/codSync';
import {
  fetchAppCredentials, upsertAppCredential, deleteAppCredential,
  fetchRecentSyncLogs, fetchCarrierWebhook, saveCarrierWebhook,
  type AppCredential, type CarrierSyncLog,
} from '../data/appsIntegrations';

interface TestResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  hint?: string;
  httpStatus?: number;
  response?: string;
  error?: string;
  trace?: string[];
  version?: string;
}

/** Turn a raw /api/cod-sync result into a short human verdict. */
function verdict(r: TestResult): { tone: 'ok' | 'warn' | 'err'; title: string; detail: string } {
  if (r.reason === 'supabase_env_missing')
    return { tone: 'err', title: 'Serveur non configuré', detail: r.hint || 'Variables Supabase manquantes côté serveur (Vercel).' };
  if (r.reason === 'no_active_credentials')
    return { tone: 'warn', title: 'Aucune clé active', detail: r.hint || 'Enregistrez la clé/secret et activez le compte.' };
  if (r.reason === 'provider_not_wired' || r.reason === 'unknown_provider')
    return { tone: 'warn', title: 'Endpoint non câblé', detail: 'Ce transporteur n’a pas encore d’endpoint configuré.' };
  if (r.error) return { tone: 'err', title: 'Erreur réseau', detail: r.error };
  const invalidCreds = /invalid access data|invalid (api )?(key|secret|access)|access denied/i.test(r.response || '');
  if (typeof r.httpStatus === 'number') {
    if (r.ok) return { tone: 'ok', title: `Transporteur OK (HTTP ${r.httpStatus})`, detail: 'Commande transmise. Vérifiez le tableau de bord du transporteur.' };
    if (r.httpStatus === 401 || r.httpStatus === 403 || invalidCreds) return { tone: 'err', title: 'Clé/secret refusés par le transporteur', detail: 'Testé en direct : le transporteur rejette ce secret (« invalid access data »). Il est invalide ou périmé. Recopiez-le depuis Réglages → API (bouton Copier), ou cliquez Regenerate, puis Save et re-testez.' };
    return { tone: 'warn', title: `Réponse ${r.httpStatus}`, detail: r.response || 'Voir la réponse brute du transporteur ci-dessous.' };
  }
  return { tone: 'warn', title: 'Réponse inconnue', detail: JSON.stringify(r).slice(0, 200) };
}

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
  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({});
  const [logs, setLogs] = useState<CarrierSyncLog[]>([]);
  // Per-carrier Google-Sheet Web App URL — orders for this carrier are routed here.
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookSaving, setWebhookSaving] = useState(false);
  const [webhookSaved, setWebhookSaved] = useState(false);

  function loadLogs() {
    if (!provider) return;
    fetchRecentSyncLogs(provider.slug).then(setLogs);
  }

  useEffect(() => {
    if (!provider) return;
    let cancelled = false;
    setLoading(true);
    setTestResults({});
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
    fetchRecentSyncLogs(provider.slug).then((l) => { if (!cancelled) setLogs(l); });
    fetchCarrierWebhook(provider.slug).then((u) => { if (!cancelled) setWebhookUrl(u); });
    return () => { cancelled = true; };
  }, [provider]);

  async function saveWebhook() {
    if (!provider) return;
    setWebhookSaving(true); setWebhookSaved(false);
    const res = await saveCarrierWebhook(provider.slug, webhookUrl);
    setWebhookSaving(false); setWebhookSaved(res.ok);
    if (res.ok) setTimeout(() => setWebhookSaved(false), 1800);
  }

  if (!provider) return <Navigate to="/admin/apps" replace />;

  const needsSecret = provider.needsSecret;
  // Only COD in Africa / CodPay have two accounts; the rest are single-account.
  const sellerRows = provider.multiSeller ? SELLERS : SELLERS.filter((s) => s.id === 'us');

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

  /** Send a synthetic order through /api/cod-sync and show the exact result —
   *  this is the diagnostic that reveals WHY a real order isn't arriving. */
  async function runTest(sellerId: string) {
    if (!provider) return;
    setTesting(sellerId);
    setTestResults((r) => ({ ...r, [sellerId]: undefined as unknown as TestResult }));
    const stamp = Date.now().toString(36).toUpperCase();
    const order = {
      id: `TEST-${stamp}`,
      customerName: 'TEST Cauri Shop',
      phone: '+225 0700000000',
      countryCode: provider.testCountry || 'CI',
      city: 'Test City',
      address: 'Adresse de test, Test City',
      total: 1000,
      storeName: 'Cauri Shop',
      items: [{ sku: 'TEST-SKU', name: 'Produit de test', quantity: 1, price: 1000 }],
    };
    try {
      const resp = await fetch('/api/cod-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: provider.slug, sellerTag: sellerId, test: true, order, sb: publicSupabaseCreds() }),
      });
      let json: TestResult;
      try { json = await resp.json(); }
      catch { json = { ok: false, error: `Réponse non-JSON (HTTP ${resp.status}). L'endpoint /api/cod-sync est-il déployé ?` }; }
      if (!resp.ok && resp.status >= 500) json = { ok: false, error: `La fonction /api/cod-sync a renvoyé HTTP ${resp.status}.` };
      setTestResults((r) => ({ ...r, [sellerId]: json }));
    } catch (err) {
      setTestResults((r) => ({ ...r, [sellerId]: { ok: false, error: `Impossible d'atteindre /api/cod-sync : ${String(err)}` } }));
    } finally {
      setTesting(null);
      loadLogs();
    }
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

      {/* Google-Sheet relay URL — routes THIS carrier's orders to ITS OWN sheet. */}
      <Card className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-base">📄</span>
          <h3 className="text-sm font-extrabold text-[var(--admin-text)]">{t('apps.carrier.sheetUrl')}</h3>
        </div>
        <p className="text-[11px] text-[var(--admin-muted)] leading-relaxed">{t('apps.carrier.sheetUrlHint')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="url"
            value={webhookUrl}
            onChange={(e) => { setWebhookUrl(e.target.value); setWebhookSaved(false); }}
            placeholder="https://script.google.com/macros/s/…/exec"
            className="admin-input flex-1 min-w-[220px] text-xs font-mono"
            autoComplete="off"
          />
          <button
            onClick={saveWebhook}
            disabled={webhookSaving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-extrabold text-white shadow-md hover:opacity-90 disabled:opacity-50 active:scale-95 transition"
            style={{ background: `linear-gradient(135deg, ${provider.color}, ${provider.color}cc)` }}
          >
            {webhookSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : webhookSaved ? <Check className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
            {webhookSaving ? t('apps.cod.saving') : webhookSaved ? t('apps.cod.saved') : t('apps.cod.save')}
          </button>
        </div>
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
          {sellerRows.map((s) => {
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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {row.existing ? (
                    <button onClick={() => remove(s.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition">
                      <Trash2 className="w-3.5 h-3.5" /> {t('apps.cod.delete')}
                    </button>
                  ) : <span />}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => runTest(s.id)}
                      disabled={testing === s.id || !row.api_key.trim()}
                      title={t('apps.carrier.testHint')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[var(--admin-text)] bg-[var(--admin-hover)] hover:bg-[var(--admin-border)] disabled:opacity-50 transition"
                    >
                      {testing === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      {t('apps.carrier.test')}
                    </button>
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
                </div>

                {testResults[s.id] && (() => {
                  const v = verdict(testResults[s.id]);
                  const tone = v.tone === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700'
                    : v.tone === 'warn'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-700'
                      : 'bg-red-500/10 border-red-500/30 text-red-700';
                  return (
                    <div className={`rounded-xl border p-3 text-xs ${tone}`}>
                      <p className="font-extrabold">{v.title}</p>
                      <p className="mt-0.5 font-medium opacity-90">{v.detail}</p>
                      {Array.isArray(testResults[s.id].trace) && testResults[s.id].trace!.length > 0 && (
                        <ol className="mt-2 space-y-0.5">
                          {testResults[s.id].trace!.map((step, i) => (
                            <li key={i} className="font-mono text-[10px] text-[var(--admin-text-soft)]">{i + 1}. {step}</li>
                          ))}
                        </ol>
                      )}
                      {testResults[s.id].response && (
                        <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-black/5 p-2 text-[10px] leading-relaxed whitespace-pre-wrap break-all text-[var(--admin-text-soft)]">
                          {testResults[s.id].response}
                        </pre>
                      )}
                      <p className="mt-1.5 text-[9px] font-mono text-[var(--admin-muted)]">
                        {testResults[s.id].version ? `engine: ${testResults[s.id].version}` : '⚠ engine: ancien build (redéployez)'}
                      </p>
                    </div>
                  );
                })()}
              </Card>
            );
          })}
        </div>
      )}

      {/* Recent sync attempts (real + test) — the audit trail. */}
      {logs.length > 0 && (
        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[var(--admin-text)]">{t('apps.carrier.recent')}</h3>
            <button onClick={loadLogs} className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--admin-muted)] hover:text-[var(--admin-text)]">
              <RefreshCw className="w-3 h-3" /> {t('orders.refresh')}
            </button>
          </div>
          <div className="divide-y divide-[var(--admin-border)]">
            {logs.map((l) => (
              <div key={l.id} className="flex items-center gap-2 py-1.5 text-xs">
                <span className={[
                  'w-2 h-2 rounded-full shrink-0',
                  l.outcome === 'sent' ? 'bg-emerald-500' : l.outcome === 'skipped' ? 'bg-amber-500' : 'bg-red-500',
                ].join(' ')} />
                <span className="font-mono text-[var(--admin-text-soft)] truncate max-w-[120px]">{l.order_id}</span>
                <span className="text-[var(--admin-muted)]">{l.seller_tag}</span>
                {l.is_test && <span className="text-[9px] font-bold uppercase px-1 rounded bg-[var(--admin-hover)] text-[var(--admin-muted)]">test</span>}
                <span className="ml-auto font-bold text-[var(--admin-text)]">
                  {l.http_status ? `HTTP ${l.http_status}` : (l.reason || l.outcome)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <p className="text-[11px] text-[var(--admin-muted)] leading-relaxed">🔒 {t('apps.cod.security')}</p>
    </div>
  );
}
