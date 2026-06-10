import { useMemo, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Megaphone, X, Copy, Check, ChevronDown, Rocket, Plus, Trash2, AlertTriangle } from 'lucide-react';
import {
  emptyAdsForm, buildCampaignPrompt, campaignName, structureCounts, missingFields,
  type AdsCampaignForm, type Objectif, type FinalAction, type CTA, type StructureMode,
} from '../lib/adsTemplate';

interface AdsModalProps {
  product: { id: string; name?: string; sku?: string; country?: string; seo_slug?: string; countryLabel?: string };
  onClose: () => void;
}

export function AdsModal({ product, onClose }: AdsModalProps) {
  const [form, setForm] = useState<AdsCampaignForm>(() => emptyAdsForm(product));
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);

  function set<K extends keyof AdsCampaignForm>(key: K, value: AdsCampaignForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const prompt = useMemo(() => buildCampaignPrompt(form), [form]);
  const counts = structureCounts(form);
  const missing = missingFields(form);
  const name = campaignName(form);

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the preview is still visible to copy manually */
      setShowPreview(true);
    }
  }

  function updateAdSet(i: number, creatives: number) {
    setForm((f) => ({ ...f, adSets: f.adSets.map((a, j) => (j === i ? { creatives } : a)) }));
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        className="relative w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col"
        style={{ boxShadow: '0 25px 70px -15px rgba(0,0,0,0.55)' }}
        initial={{ opacity: 0, scale: 0.93, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.93, y: 24 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FF9800]/15 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5 text-[#FF9800]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-[var(--admin-text)] leading-tight">Ads Manager</h3>
              <p className="text-xs text-[var(--admin-muted)] truncate">{product.name ?? product.id}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Campaign name preview */}
          <div className="rounded-xl bg-gradient-to-br from-[#FF9800]/10 to-violet-500/10 border border-[#FF9800]/20 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Nom de campagne</p>
            <p className="text-sm font-extrabold text-[var(--admin-text)] mt-0.5 break-words">{name || '— (remplis Matricule, Pays, Produit)'}</p>
            <p className="text-[11px] text-[var(--admin-muted)] mt-1">{counts.adSets} Ad Set(s) · {counts.ads} Ad(s)</p>
          </div>

          {/* Brief */}
          <Section title="Brief">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Matricule produit"><input className="admin-input" value={form.matricule} onChange={(e) => set('matricule', e.target.value)} placeholder="B123" /></Field>
              <Field label="Nom produit"><input className="admin-input" value={form.productName} onChange={(e) => set('productName', e.target.value)} placeholder="Ensemble Santoni" /></Field>
              <Field label="Lien Drive créatives"><input className="admin-input" value={form.driveLink} onChange={(e) => set('driveLink', e.target.value)} placeholder="https://drive.google.com/…" /></Field>
              <Field label="Website URL"><input className="admin-input" value={form.websiteUrl} onChange={(e) => set('websiteUrl', e.target.value)} placeholder="https://qas.ma/products/…" /></Field>
              <Field label="Display link (optionnel)"><input className="admin-input" value={form.displayLink} onChange={(e) => set('displayLink', e.target.value)} placeholder="qas.ma" /></Field>
              <Field label="Ciblage (Pays / Ville)"><input className="admin-input" value={form.targeting} onChange={(e) => set('targeting', e.target.value)} placeholder="Côte d'Ivoire / Abidjan" /></Field>
              <Field label="Date de lancement"><input type="date" className="admin-input" value={form.launchDate} onChange={(e) => set('launchDate', e.target.value)} /></Field>
              <Field label="Objectif">
                <Segmented<Objectif> value={form.objectif} onChange={(v) => set('objectif', v)} options={[['Lead', 'Lead'], ['Sales', 'Sales']]} />
              </Field>
              <Field label="CTA">
                <Segmented<CTA> value={form.cta} onChange={(v) => set('cta', v)} options={[['Order Now', 'Order Now'], ['Shop Now', 'Shop Now']]} />
              </Field>
              <Field label="Action finale">
                <Segmented<FinalAction> value={form.finalAction} onChange={(v) => set('finalAction', v)} options={[['Draft', 'Brouillon'], ['LIVE', 'LIVE']]} />
              </Field>
            </div>
          </Section>

          {/* Structure */}
          <Section title="Structure de la campagne">
            <Segmented<StructureMode>
              value={form.structureMode}
              onChange={(v) => set('structureMode', v)}
              options={[['auto', 'Auto (1 Ad / créative)'], ['custom', 'Personnalisée']]}
            />
            {form.structureMode === 'auto' ? (
              <div className="mt-3">
                <Field label="Nombre de créatives (= nombre d'Ad Sets)">
                  <input
                    type="number" min={1} className="admin-input w-32"
                    value={form.creativesCount}
                    onChange={(e) => set('creativesCount', Math.max(1, Number(e.target.value) || 1))}
                  />
                </Field>
                <p className="text-[11px] text-[var(--admin-muted)] mt-1.5">{form.creativesCount} Ad Set(s), 1 Ad chacun.</p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {form.adSets.map((a, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--admin-text)] w-20">Ad Set {i + 1}</span>
                    <input
                      type="number" min={1} className="admin-input w-24"
                      value={a.creatives}
                      onChange={(e) => updateAdSet(i, Math.max(1, Number(e.target.value) || 1))}
                    />
                    <span className="text-[11px] text-[var(--admin-muted)]">créative(s)</span>
                    {form.adSets.length > 1 && (
                      <button onClick={() => set('adSets', form.adSets.filter((_, j) => j !== i))} className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg transition">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <button onClick={() => set('adSets', [...form.adSets, { creatives: 1 }])} className="inline-flex items-center gap-1 text-xs font-bold text-[#FF9800] hover:underline">
                  <Plus className="w-3.5 h-3.5" /> Ajouter un Ad Set
                </button>
              </div>
            )}
          </Section>

          {/* Créatives + Ad Copy */}
          <Section title="Créatives + Ad Copy">
            <textarea
              className="admin-input min-h-[120px] font-mono text-xs leading-relaxed"
              value={form.creativesBlock}
              onChange={(e) => set('creativesBlock', e.target.value)}
              placeholder={'Creative 1 — nom_fichier.mp4\nPrimary Text : …\nHeadline : …\nDescription : …\n\nCreative 2 — …'}
            />
            <p className="text-[11px] text-[var(--admin-muted)] mt-1">⚠️ Pas de nom de pays, ville, ni monnaie dans les textes.</p>
          </Section>

          {/* Advanced */}
          <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden">
            <button onClick={() => setShowAdvanced((s) => !s)} className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-extrabold text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition">
              <span>Réglages avancés (valeurs par défaut)</span>
              <ChevronDown className={['w-4 h-4 transition-transform', showAdvanced ? 'rotate-180' : ''].join(' ')} />
            </button>
            {showAdvanced && (
              <div className="px-4 pb-4 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[var(--admin-border)]">
                <Field label="Budget / Ad Set"><input className="admin-input" value={form.budgetPerAdSet} onChange={(e) => set('budgetPerAdSet', e.target.value)} /></Field>
                <Field label="Ad Account"><input className="admin-input" value={form.adAccount} onChange={(e) => set('adAccount', e.target.value)} /></Field>
                <Field label="Pixel"><input className="admin-input" value={form.pixel} onChange={(e) => set('pixel', e.target.value)} /></Field>
                <Field label="Page Facebook"><input className="admin-input" value={form.facebookPage} onChange={(e) => set('facebookPage', e.target.value)} /></Field>
                <div className="sm:col-span-2">
                  <Field label="Note spéciale (optionnel)"><input className="admin-input" value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="age, exclusion, remarque…" /></Field>
                </div>
              </div>
            )}
          </div>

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
          <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden">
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
            disabled
            title="Le lancement automatique via Claude arrive à l'étape 2 (connexion API + Pipeboard MCP)."
            className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold text-white bg-gradient-to-br from-[#FF9800] to-[#E07B25] opacity-60 cursor-not-allowed"
          >
            <Rocket className="w-4 h-4" /> Lancer via Claude (Étape 2)
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-2">{title}</p>
      {children}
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
