import { useState, type ReactNode } from 'react';
import { Download, FileSpreadsheet, FileText, Table2, Loader2, ChevronDown } from 'lucide-react';
import { exportData, type ExportColumn, type ExportFormat } from '../lib/export';
import { useLocale } from '../contexts/LocaleContext';

interface ExportButtonProps<T> {
  rows: T[];
  columns: ExportColumn<T>[];
  /** Base file name without extension, e.g. "commandes". */
  filename: string;
  /** Title used inside the PDF / Excel sheet. */
  title?: string;
  /** Optional extra classes for the trigger button. */
  className?: string;
  /**
   * When the visible `rows` are only one server-side page, provide a resolver
   * that fetches the FULL matching set on demand so the export isn't truncated.
   */
  resolveRows?: () => Promise<T[]>;
  /** Total matching rows (for the footer count when paginated). */
  totalRows?: number;
}

const FORMATS: { fmt: ExportFormat; label: string; ext: string; icon: ReactNode; color: string }[] = [
  { fmt: 'csv', label: 'CSV', ext: '.csv', icon: <Table2 className="w-4 h-4" />, color: '#16A34A' },
  { fmt: 'xlsx', label: 'Excel', ext: '.xlsx', icon: <FileSpreadsheet className="w-4 h-4" />, color: '#0F9D58' },
  { fmt: 'pdf', label: 'PDF', ext: '.pdf', icon: <FileText className="w-4 h-4" />, color: '#DC2626' },
];

export function ExportButton<T,>({ rows, columns, filename, title, className, resolveRows, totalRows }: ExportButtonProps<T>) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<ExportFormat | null>(null);

  const disabled = rows.length === 0;

  async function run(format: ExportFormat) {
    if (busy) return;
    setBusy(format);
    try {
      const data = resolveRows ? await resolveRows() : rows;
      await exportData(format, { rows: data, columns, filename, title });
    } catch (e) {
      console.error('[export] failed', e);
    } finally {
      setBusy(null);
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        title={disabled ? t('export.empty') : t('export.button')}
        className={[
          'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition active:scale-95',
          'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-hover)]',
          disabled ? 'opacity-50 cursor-not-allowed' : '',
          className ?? '',
        ].join(' ')}
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin text-[#FF9800]" /> : <Download className="w-4 h-4" />}
        {t('export.button')}
        <ChevronDown className={['w-3.5 h-3.5 transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>

      {open && (
        <>
          {/* Click-away layer */}
          <div className="fixed inset-0 z-20" onClick={() => !busy && setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xl overflow-hidden z-30">
            <p className="px-3 pt-2.5 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)]">
              {t('export.format')}
            </p>
            {FORMATS.map((f) => (
              <button
                key={f.fmt}
                type="button"
                onClick={() => run(f.fmt)}
                disabled={!!busy}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-sm font-bold text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition-colors text-left disabled:opacity-60"
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: f.color + '1A', color: f.color }}
                >
                  {busy === f.fmt ? <Loader2 className="w-4 h-4 animate-spin" /> : f.icon}
                </span>
                <span className="flex-1">{f.label}</span>
                <span className="text-[10px] font-bold text-[var(--admin-muted)] tabular-nums">{f.ext}</span>
              </button>
            ))}
            <div className="px-3 py-2 border-t border-[var(--admin-border)]">
              <span className="text-[10px] font-medium text-[var(--admin-muted)]">
                {totalRows ?? rows.length} {t('export.rows')}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
