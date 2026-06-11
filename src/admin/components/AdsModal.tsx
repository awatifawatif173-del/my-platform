import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Megaphone, X, Copy, Check, ChevronDown, Rocket, Plus, Trash2, AlertTriangle,
  Search, Minus, Globe2, Layers, Loader2, AlertCircle, CheckCircle2, Link2, ImagePlus, Cpu, RefreshCw,
} from 'lucide-react';
import {
  emptyAdsForm, buildCampaignPrompt, campaignName, structureCounts, missingFields, targetingLabel,
  ADS_MODELS,
  type AdsCampaignForm, type Objectif, type FinalAction, type CTA,
} from '../lib/adsTemplate';
import { worldCountries, countryDisplayName } from '../../lib/worldCountries';
import { flagEmoji } from '../../lib/flags';
import { uploadImageFile } from '../../lib/storage';
import { markCampaignActive } from '../lib/adsStatus';
import { ClaudeStatusBadge } from './ClaudeStatusBadge';

interface AdsModalProps {
  product: { id: string; name?: string; sku?: string; country?: string; seo_slug?: string; image?: string; images?: string[] };
  onClose: () => void;
  /** Called after a successful launch so the list can flip the Push badge green. */
  onLaunched?: (productId: string) => void;
}

const rid = () => Math.random().toString(36).slice(2, 9);

// High-contrast Ads-modal input — empty/placeholder vs filled is instantly
// readable: empty = dim border, filled = bright brand border + bold text.
function adsInput(value: unknown, extra = ''): string {
  const isFilled = typeof value === 'string' ? value.trim().length > 0 : !!value;
  return [
    'w-full h-10 px-3 rounded-xl bg-[var(--admin-input)] text-sm text-[var(--admin-text)]',
    'placeholder:text-[var(--admin-muted)] outline-none border-2 transition',
    'focus:border-[#FF9800] focus:ring-2 focus:ring-[#FF9800]/15',
    isFilled
      ? 'border-[#FF9800]/55 bg-[var(--admin-surface)] font-semibold text-[var(--admin-text)]'
      : 'border-[var(--admin-border)]',
    extra,
  ].filter(Boolean).join(' ');
}

/** Tiny success chime via the Web Audio API (no asset, guarded). */
function playDing() {
  try {
    const Ctx = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext });
    const AC = Ctx.AudioContext ?? Ctx.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.setValueAtTime(1320, ctx.currentTime + 0.1);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.36);
  } catch { /* audio blocked — silent */ }
}

export function AdsModal({ product, onClose, onLaunched }: AdsModalProps) {
  const [form, setForm] = useState<AdsCampaignForm>(() => emptyAdsForm(product));
  const [adSetIds, setAdSetIds] = useState<string[]>(() => form.adSets.map(rid));
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [launchPhase, setLaunchPhase] = useState<'idle' | 'sending' | 'done'>('idle');
  const fileRef = useRef<HTMLInputElement>(null);
  const [launchResult, setLaunchResult] = useState<
    | { ok: true; summary: string }
    | { ok: false; message: string }
    | null
  >(null);

  function set<K extends keyof AdsCampaignForm>(key: K, value: AdsCampaignForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const prompt = useMemo(() => buildCampaignPrompt(form), [form]);
  const counts = structureCounts(form);
  const missing = missingFields(form);
  const name = campaignName(form);

  function addAdSet() {
    setForm((f) => ({ ...f, adSets: [...f.adSets, { creatives: 1 }] }));
    setAdSetIds((ids) => [...ids, rid()]);
  }
  function removeAdSet(i: number) {
    setForm((f) => ({ ...f, adSets: f.adSets.filter((_, j) => j !== i) }));
    setAdSetIds((ids) => ids.filter((_, j) => j !== i));
  }
  function setCreatives(i: number, n: number) {
    setForm((f) => ({ ...f, adSets: f.adSets.map((a, j) => (j === i ? { creatives: Math.max(1, n) } : a)) }));
  }

  function toggleAsset(url: string) {
    setForm((f) => ({
      ...f,
      assetImages: f.assetImages.includes(url) ? f.assetImages.filter((u) => u !== url) : [...f.assetImages, url],
    }));
  }
  async function uploadAssets(files: FileList | File[]) {
    const arr = Array.from(files).slice(0, 6);
    if (arr.length === 0) return;
    setUploading(true);
    try {
      const urls = await Promise.all(arr.map((file) => uploadImageFile(file, 'ads-assets')));
      setForm((f) => ({ ...f, assetImages: [...new Set([...f.assetImages, ...urls])] }));
    } catch (e) {
      console.error('[ads] asset upload', e);
    } finally {
      setUploading(false);
    }
  }

  async function launchViaClaude() {
    if (missing.length > 0 || launching) return;
    setLaunching(true);
    setLaunchResult(null);
    // No blocking pre-flight — the ClaudeStatusBadge already shows live
    // capacity; we go straight to sending and report whatever the API returns.
    setLaunchPhase('sending');
    try {
      const res = await fetch('/api/launch-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brief: prompt,
          campaignName: name,
          finalAction: form.finalAction,
          model: form.model,
          productLink: form.productLink.trim() || undefined,
          images: form.assetImages,
          hasManualCopy: !!form.creativesBlock.trim(),
          adAccountId: form.adAccountId || undefined,
          adAccountName: form.adAccountName || undefined,
          pixelId: form.pixelId || undefined,
          pixelName: form.pixelName || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setLaunchPhase('done');
        playDing();
        setLaunchResult({ ok: true, summary: data.summary ?? 'Campagne créée en brouillon avec succès.' });
        markCampaignActive(product.id);
        onLaunched?.(product.id);
        // Flash "Done", then route back to the catalog (close the modal).
        setTimeout(() => { onClose(); }, 1400);
      } else {
        setLaunchPhase('idle');
        setLaunchResult({ ok: false, message: data?.message ?? `Erreur ${res.status}` });
      }
    } catch (err) {
      setLaunchPhase('idle');
      const msg = err instanceof Error ? err.message : String(err);
      setLaunchResult({ ok: false, message: `Erreur réseau : ${msg}` });
    } finally {
      setLaunching(false);
    }
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setShowPreview(true);
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,10,5,0.7)', backdropFilter: 'blur(8px)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        className="relative w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-3xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col"
        style={{ boxShadow: '0 30px 80px -20px rgba(0,0,0,0.6)' }}
        initial={{ opacity: 0, scale: 0.94, y: 28 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, y: 28 }}
        transition={{ type: 'spring', stiffness: 340, damping: 30 }}
      >
        {/* Header — branded gradient */}
        <div className="relative px-5 py-4 border-b border-[var(--admin-border)] shrink-0 overflow-hidden">
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#FF9800]/12 via-transparent to-violet-500/10 pointer-events-none" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF9800] to-[#E07B25] flex items-center justify-center shadow-lg shadow-[#FF9800]/30 shrink-0">
                <Megaphone className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-[var(--admin-text)] leading-tight">Ads Manager</h3>
                <p className="text-xs text-[var(--admin-muted)] truncate">{product.name ?? product.id}</p>
              </div>
            </div>
            {/* Live Claude capacity (rate-limit window ÷ avg tokens per campaign) */}
            <div className="hidden sm:flex items-center"><ClaudeStatusBadge /></div>
            <button onClick={onClose} className="p-1.5 rounded-xl text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Campaign name preview */}
          <motion.div layout className="rounded-2xl bg-gradient-to-br from-[#FF9800]/10 to-violet-500/10 border border-[#FF9800]/20 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF9800]">Nom de campagne</p>
            <p className="text-base font-extrabold text-[var(--admin-text)] mt-1 break-words">{name || '— (remplis Matricule, Pays, Produit)'}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge>{counts.adSets} Ad Set{counts.adSets > 1 ? 's' : ''}</Badge>
              <Badge>{counts.ads} Ad{counts.ads > 1 ? 's' : ''}</Badge>
              <Badge>{form.objectif}</Badge>
            </div>
          </motion.div>

          {/* Brief */}
          {/* Pipboard resources (friendly names) — at the very top of the form */}
          <Section title="Compte publicitaire & Pixel">
            <PipboardResourcePickers form={form} set={set} adsInput={adsInput} />
          </Section>

          <Section title="Brief">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Matricule produit"><input className={adsInput(form.matricule)} value={form.matricule} onChange={(e) => set('matricule', e.target.value)} placeholder="B123" /></Field>
              <Field label="Nom produit"><input className={adsInput(form.productName)} value={form.productName} onChange={(e) => set('productName', e.target.value)} placeholder="Ensemble Santoni" /></Field>
              <Field label="Lien Drive créatives"><input className={adsInput(form.driveLink)} value={form.driveLink} onChange={(e) => set('driveLink', e.target.value)} placeholder="https://drive.google.com/…" /></Field>
              <Field label="Website URL"><input className={adsInput(form.websiteUrl)} value={form.websiteUrl} onChange={(e) => set('websiteUrl', e.target.value)} placeholder="https://qas.ma/products/…" /></Field>
              <Field label="Pays de ciblage">
                <CountryPicker value={form.targetingCountryCode} onChange={(c) => set('targetingCountryCode', c)} />
              </Field>
              <Field label="Ville (optionnel)"><input className={adsInput(form.targetingCity)} value={form.targetingCity} onChange={(e) => set('targetingCity', e.target.value)} placeholder="Abidjan" /></Field>
              <Field label="Date & heure de lancement"><input type="datetime-local" className={adsInput(form.launchDate)} value={form.launchDate} onChange={(e) => set('launchDate', e.target.value)} /></Field>
              <Field label="Display link (optionnel)"><input className={adsInput(form.displayLink)} value={form.displayLink} onChange={(e) => set('displayLink', e.target.value)} placeholder="qas.ma" /></Field>
              <Field label="Objectif"><Segmented<Objectif> value={form.objectif} onChange={(v) => set('objectif', v)} options={[['Lead', 'Lead'], ['Sales', 'Sales']]} /></Field>
              <Field label="CTA"><Segmented<CTA> value={form.cta} onChange={(v) => set('cta', v)} options={[['Order Now', 'Order Now'], ['Shop Now', 'Shop Now']]} /></Field>
              <Field label="Action finale"><Segmented<FinalAction> value={form.finalAction} onChange={(v) => set('finalAction', v)} options={[['Draft', 'Brouillon'], ['LIVE', 'LIVE']]} /></Field>
            </div>
          </Section>

          {/* Structure schema builder */}
          <Section title="Structure de la campagne">
            <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-input)] px-4 pb-4 pt-6">
              {/* px-1 + scroll-px so the absolute delete badges aren't clipped at the edge,
                  and pt-6 above so the badge above the first card has room. justify-center
                  centers small structures; long ones still scroll horizontally. */}
              <div className="flex items-center justify-center gap-3 overflow-x-auto overflow-y-visible pb-2 scroll-px-3 [scrollbar-width:thin]">
                {/* Campaign node */}
                <div className="shrink-0 flex flex-col items-center gap-1.5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3E2723] to-[#5d4037] text-white flex items-center justify-center shadow-lg">
                    <Megaphone className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">Campagne</span>
                </div>
                <Connector />
                {/* Ad set nodes */}
                <AnimatePresence initial={false}>
                  {form.adSets.map((a, i) => (
                    <motion.div
                      key={adSetIds[i]}
                      layout
                      initial={{ opacity: 0, scale: 0.7, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.7, y: 8 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="shrink-0"
                    >
                      <AdSetNode
                        index={i}
                        creatives={a.creatives}
                        onCreatives={(n) => setCreatives(i, n)}
                        onRemove={form.adSets.length > 1 ? () => removeAdSet(i) : undefined}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
                {/* Add button */}
                <motion.button
                  layout
                  whileTap={{ scale: 0.9 }}
                  onClick={addAdSet}
                  title="Ajouter un Ad Set"
                  className="shrink-0 w-12 h-12 rounded-full border-2 border-dashed border-[#FF9800]/50 text-[#FF9800] flex items-center justify-center hover:bg-[#FF9800]/10 transition"
                >
                  <Plus className="w-5 h-5" />
                </motion.button>
              </div>
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[var(--admin-border)]">
                <Layers className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
                <span className="text-[11px] font-bold text-[var(--admin-muted)]">{counts.adSets} Ad Set(s) · {counts.ads} Ad(s) · 1 Ad par créative</span>
              </div>
            </div>
          </Section>

          {/* Source créative — link + images Claude uses to write the copy */}
          <Section title="Source créative (pour génération auto)">
            <div className="space-y-3">
              <Field label="Lien produit (fournisseur — AliExpress / Alibaba / Amazon…)">
                <div className="relative">
                  <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
                  <input className="admin-input pl-9" value={form.productLink} onChange={(e) => set('productLink', e.target.value)} placeholder="https://www.aliexpress.com/item/…" />
                </div>
              </Field>

              <div>
                <span className="block text-[11px] font-bold text-[var(--admin-muted)] mb-1.5">
                  Visuels {form.assetImages.length > 0 ? `(${form.assetImages.length} sélectionné${form.assetImages.length > 1 ? 's' : ''})` : ''}
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {form.assetImages.map((url) => (
                    <button
                      key={url} type="button" onClick={() => toggleAsset(url)}
                      className="relative aspect-square rounded-xl overflow-hidden border-2 border-[#FF9800] group"
                      title="Retirer ce visuel"
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <span className="absolute inset-0 bg-[#FF9800]/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                        <Trash2 className="w-4 h-4 text-white drop-shadow" />
                      </span>
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FF9800] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    </button>
                  ))}
                  <button
                    type="button" onClick={() => fileRef.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-[var(--admin-border)] hover:border-[#FF9800]/50 flex flex-col items-center justify-center gap-1 text-[var(--admin-muted)] transition"
                  >
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                    <span className="text-[9px] font-bold">Ajouter</span>
                  </button>
                </div>
                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
                  onChange={async (e) => { if (e.target.files?.length) await uploadAssets(e.target.files); e.target.value = ''; }} />
                <p className="text-[11px] text-[var(--admin-muted)] mt-1.5">Claude analyse ces images (vision) + le lien pour écrire 3 ad copies + scripts vidéo.</p>
              </div>
            </div>
          </Section>

          {/* Manual ad copy — optional override */}
          <Section title="Ad Copy manuel (optionnel — sinon généré par Claude)">
            <textarea
              className="admin-input min-h-[100px] font-mono text-xs leading-relaxed"
              value={form.creativesBlock}
              onChange={(e) => set('creativesBlock', e.target.value)}
              placeholder={'Laisse vide pour génération auto, ou colle :\nCreative 1 — nom_fichier.mp4\nPrimary Text : …\nHeadline : …\nDescription : …'}
            />
            <p className="text-[11px] text-[var(--admin-muted)] mt-1">⚠️ Pas de nom de pays, ville, ni monnaie dans les textes.</p>
          </Section>

          {/* Model selector */}
          <Section title="Modèle Claude (contrôle du coût en tokens)">
            <div className="relative">
              <Cpu className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)] z-10" />
              <select
                value={form.model}
                onChange={(e) => set('model', e.target.value)}
                className="admin-input pl-9 appearance-none cursor-pointer"
              >
                {ADS_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)] pointer-events-none" />
            </div>
          </Section>

          {/* Advanced */}
          <div className="rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <button onClick={() => setShowAdvanced((s) => !s)} className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-extrabold text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition">
              <span>Réglages avancés (valeurs par défaut)</span>
              <ChevronDown className={['w-4 h-4 transition-transform', showAdvanced ? 'rotate-180' : ''].join(' ')} />
            </button>
            <AnimatePresence initial={false}>
              {showAdvanced && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="px-4 pb-4 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[var(--admin-border)]">
                    <Field label="Budget / Ad Set"><input className="admin-input" value={form.budgetPerAdSet} onChange={(e) => set('budgetPerAdSet', e.target.value)} /></Field>
                    <Field label="Ad Account"><input className="admin-input" value={form.adAccount} onChange={(e) => set('adAccount', e.target.value)} /></Field>
                    <Field label="Pixel"><input className="admin-input" value={form.pixel} onChange={(e) => set('pixel', e.target.value)} /></Field>
                    <Field label="Page Facebook"><input className="admin-input" value={form.facebookPage} onChange={(e) => set('facebookPage', e.target.value)} /></Field>
                    <div className="sm:col-span-2">
                      <Field label="Note spéciale (optionnel)"><input className="admin-input" value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="age, exclusion, remarque…" /></Field>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Launch result banner */}
          {launchResult && <LaunchResultBanner result={launchResult} />}

          {/* Checklist */}
          {missing.length === 0 ? (
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
              <Check className="w-4 h-4" /> Brief complet — prêt à envoyer.
            </div>
          ) : (
            <div className="text-xs text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
              <div className="flex items-center gap-2 font-bold mb-1"><AlertTriangle className="w-4 h-4" /> À compléter :</div>
              <ul className="list-disc list-inside space-y-0.5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
            </div>
          )}

          {/* Preview */}
          <div className="rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <button onClick={() => setShowPreview((s) => !s)} className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-extrabold text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition">
              <span>Aperçu du brief envoyé à Claude</span>
              <ChevronDown className={['w-4 h-4 transition-transform', showPreview ? 'rotate-180' : ''].join(' ')} />
            </button>
            {showPreview && (
              <pre className="px-4 pb-4 pt-1 text-[11px] leading-relaxed text-[var(--admin-text-soft)] whitespace-pre-wrap break-words border-t border-[var(--admin-border)] max-h-72 overflow-y-auto">{prompt}</pre>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[var(--admin-border)] flex items-center gap-3 shrink-0">
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--admin-text)] bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:bg-[var(--admin-hover)] transition">
            Fermer
          </button>
          <button onClick={copyBrief} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--admin-text)] bg-[var(--admin-hover)] hover:opacity-90 transition">
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copié !' : 'Copier le brief'}
          </button>
          <button
            onClick={launchViaClaude}
            disabled={missing.length > 0 || launching}
            title={missing.length > 0 ? 'Complète le brief avant de lancer' : 'Envoyer le brief à Claude pour création directe sur Meta'}
            className={[
              'ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold text-white shadow-md active:scale-95 transition disabled:opacity-60 disabled:cursor-not-allowed',
              launchPhase === 'done'
                ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-emerald-500/30'
                : 'bg-gradient-to-br from-[#FF9800] to-[#E07B25] shadow-[#FF9800]/30 hover:from-[#E68A00]',
            ].join(' ')}
          >
            {launchPhase === 'sending' ? <><Loader2 className="w-4 h-4 animate-spin" /> Envoi à Claude…</>
              : launchPhase === 'done' ? <><CheckCircle2 className="w-4 h-4" /> Done !</>
              : <><Rocket className="w-4 h-4" /> {`Lancer via Claude${form.finalAction === 'LIVE' ? ' (LIVE)' : ' (Draft)'}`}</>}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Ad Set node (animated card in the structure schema) ──
function AdSetNode({ index, creatives, onCreatives, onRemove }: {
  index: number; creatives: number; onCreatives: (n: number) => void; onRemove?: () => void;
}) {
  return (
    <div className="relative w-32 rounded-2xl border-2 border-[#FF9800]/30 bg-[var(--admin-surface)] p-3 shadow-sm">
      {onRemove && (
        <button onClick={onRemove} className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center shadow hover:bg-red-600 transition">
          <Trash2 className="w-3 h-3" />
        </button>
      )}
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF9800] text-center">Ad Set {index + 1}</p>
      <div className="flex items-center justify-center gap-2 mt-2">
        <button onClick={() => onCreatives(creatives - 1)} className="w-7 h-7 rounded-lg bg-[var(--admin-hover)] text-[var(--admin-text)] flex items-center justify-center hover:bg-[#FF9800]/15 transition">
          <Minus className="w-3.5 h-3.5" />
        </button>
        <motion.span key={creatives} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-xl font-extrabold tabular-nums text-[var(--admin-text)] w-6 text-center">
          {creatives}
        </motion.span>
        <button onClick={() => onCreatives(creatives + 1)} className="w-7 h-7 rounded-lg bg-[var(--admin-hover)] text-[var(--admin-text)] flex items-center justify-center hover:bg-[#FF9800]/15 transition">
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-[10px] text-[var(--admin-muted)] text-center mt-1.5">créative(s) / ad(s)</p>
    </div>
  );
}

function Connector() {
  return (
    <div className="shrink-0 flex items-center" aria-hidden>
      <span className="w-6 border-t-2 border-dashed border-[#FF9800]/40" />
      <span className="w-1.5 h-1.5 rounded-full bg-[#FF9800]/60" />
    </div>
  );
}

// ── Premium searchable country picker (all world countries) ──
function CountryPicker({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const all = useMemo(() => worldCountries(), []);
  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return all;
    return all.filter((c) => c.name.toLowerCase().includes(query) || c.code.toLowerCase().startsWith(query));
  }, [all, q]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button" onClick={() => setOpen((o) => !o)}
        className="admin-input flex items-center gap-2 text-left w-full"
      >
        {value ? (
          <>
            <span className="text-base leading-none">{flagEmoji(value)}</span>
            <span className="truncate flex-1">{countryDisplayName(value)}</span>
          </>
        ) : (
          <>
            <Globe2 className="w-4 h-4 text-[var(--admin-muted)]" />
            <span className="truncate flex-1 text-[var(--admin-muted)]">Choisir un pays…</span>
          </>
        )}
        <ChevronDown className={['w-4 h-4 text-[var(--admin-muted)] transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute z-50 left-0 right-0 mt-1.5 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden"
          >
            <div className="p-2 border-b border-[var(--admin-border)]">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
                <input
                  autoFocus value={q} onChange={(e) => setQ(e.target.value)}
                  placeholder="Tape la première lettre…"
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50"
                />
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto py-1">
              {list.map((c) => (
                <button
                  key={c.code} type="button"
                  onClick={() => { onChange(c.code); setOpen(false); setQ(''); }}
                  className={[
                    'w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition-colors text-left',
                    value === c.code ? 'bg-[#FF9800]/10 text-[#FF9800] font-bold' : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]',
                  ].join(' ')}
                >
                  <span className="text-base leading-none w-6 text-center">{c.flag}</span>
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-[10px] font-bold text-[var(--admin-muted)] tabular-nums">{c.code}</span>
                  {value === c.code && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
              {list.length === 0 && <p className="text-xs text-center py-5 text-[var(--admin-muted)]">Aucun pays trouvé</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── small UI helpers ──
interface LaunchResultState {
  ok: boolean;
  /** Populated on success. */
  summary?: string;
  /** Populated on failure. */
  message?: string;
}

function LaunchResultBanner({ result }: { result: LaunchResultState }) {
  const text = result.ok ? (result.summary ?? '') : (result.message ?? '');
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={[
        'text-xs font-bold border rounded-xl px-3 py-2.5 flex items-start gap-2',
        result.ok
          ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
          : 'text-red-700 dark:text-red-300 bg-red-500/10 border-red-500/30',
      ].join(' ')}
    >
      {result.ok
        ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
      <div className="flex-1 min-w-0">
        <p className="font-extrabold mb-0.5">{result.ok ? 'Campagne créée' : 'Échec'}</p>
        <p className="font-medium leading-snug whitespace-pre-wrap">{text}</p>
      </div>
    </motion.div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--admin-muted)] mb-2">{title}</p>
      {children}
    </div>
  );
}

// Pipboard friendly-name pickers (Ad Account + Pixel). Fetches the list from
// /api/pipboard-resources, falls back to text inputs if Pipboard isn't reachable
// so the merchant can still paste an ID manually and launch.
interface PipboardResource { id: string; name: string }
interface PipboardResources {
  ad_accounts: PipboardResource[];
  pixels: PipboardResource[];
  cached: boolean;
  message?: string;
}
function PipboardResourcePickers({
  form, set, adsInput,
}: {
  form: AdsCampaignForm;
  set: <K extends keyof AdsCampaignForm>(k: K, v: AdsCampaignForm[K]) => void;
  adsInput: (value: unknown, extra?: string) => string;
}) {
  const [data, setData] = useState<PipboardResources | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load(force = false) {
    if (force) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(`/api/pipboard-resources${force ? '?refresh=1' : ''}`);
      const json = (await res.json()) as PipboardResources;
      setData(json);
    } catch (e) {
      setData({ ad_accounts: [], pixels: [], cached: false, message: e instanceof Error ? e.message : 'Erreur réseau' });
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }
  useEffect(() => { void load(); }, []);

  const hasAccounts = (data?.ad_accounts.length ?? 0) > 0;
  const hasPixels = (data?.pixels.length ?? 0) > 0;
  const showFallback = !loading && !hasAccounts && !hasPixels;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Ad Account (par nom)">
          {hasAccounts ? (
            <select
              className={adsInput(form.adAccountName)}
              value={form.adAccountId}
              onChange={(e) => {
                const id = e.target.value;
                const acc = data!.ad_accounts.find((a) => a.id === id);
                set('adAccountId', id);
                set('adAccountName', acc?.name ?? '');
              }}
            >
              <option value="">— Choisir un compte —</option>
              {data!.ad_accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          ) : (
            <input
              className={adsInput(form.adAccountName)}
              value={form.adAccountName}
              onChange={(e) => { set('adAccountName', e.target.value); set('adAccountId', ''); }}
              placeholder={loading ? 'Chargement…' : 'Aucun compte renvoyé — saisir le nom'}
              disabled={loading}
            />
          )}
        </Field>
        <Field label="Pixel (par nom)">
          {hasPixels ? (
            <select
              className={adsInput(form.pixelName)}
              value={form.pixelId}
              onChange={(e) => {
                const id = e.target.value;
                const px = data!.pixels.find((p) => p.id === id);
                set('pixelId', id);
                set('pixelName', px?.name ?? '');
              }}
            >
              <option value="">— Choisir un pixel —</option>
              {data!.pixels.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          ) : (
            <input
              className={adsInput(form.pixelName)}
              value={form.pixelName}
              onChange={(e) => { set('pixelName', e.target.value); set('pixelId', ''); }}
              placeholder={loading ? 'Chargement…' : 'Aucun pixel renvoyé — saisir le nom'}
              disabled={loading}
            />
          )}
        </Field>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-[var(--admin-muted)] font-medium">
        <button
          type="button"
          onClick={() => void load(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--admin-hover)] hover:bg-[var(--admin-surface)] text-[var(--admin-text)] disabled:opacity-50 transition"
        >
          {refreshing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
          Resynchroniser
        </button>
        {showFallback && data?.message ? (
          <span className="text-amber-600 dark:text-amber-400">{data.message}</span>
        ) : data?.cached ? (
          <span>Liste mise en cache (10 min) — pense à resynchroniser après une modif côté Pipboard.</span>
        ) : null}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold text-[var(--admin-muted)] mb-1">{label}</span>
      {children}
    </label>
  );
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-soft)]">{children}</span>;
}

function Segmented<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: [T, string][];
}) {
  return (
    <div className="inline-flex p-0.5 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)]">
      {options.map(([val, label]) => (
        <button
          key={val} type="button" onClick={() => onChange(val)}
          className={[
            'px-3 py-1.5 rounded-lg text-xs font-bold transition',
            value === val ? 'bg-[#FF9800] text-white shadow-sm' : 'text-[var(--admin-text-soft)] hover:text-[var(--admin-text)]',
          ].join(' ')}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
