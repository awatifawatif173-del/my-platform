/**
 * Universal data export — CSV / Excel (.xlsx) / PDF.
 *
 * Heavy libs (`xlsx`, `jspdf`) are loaded with dynamic `import()` so they live
 * in their own chunks and are fetched **only** when the admin actually clicks a
 * format. They never enter the storefront bundle (the storefront never imports
 * this file, and the admin app itself is already lazy-loaded in App.tsx).
 */

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';

export interface ExportColumn<T> {
  /** Column header shown in the file. */
  header: string;
  /** Cell value for a given row. Numbers stay numeric in Excel (so they sum). */
  value: (row: T) => string | number;
}

export interface ExportOptions<T> {
  rows: T[];
  columns: ExportColumn<T>[];
  /** Base file name, without extension or date. e.g. "commandes". */
  filename: string;
  /** Human title used for the PDF heading and the Excel sheet name. */
  title?: string;
}

// ──────────────────────────────────────────────────────────────
// Shared helpers
// ──────────────────────────────────────────────────────────────
function dateStamp(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a tick to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function headerRow<T>(columns: ExportColumn<T>[]): string[] {
  return columns.map((c) => c.header);
}

function bodyMatrix<T>(rows: T[], columns: ExportColumn<T>[]): (string | number)[][] {
  return rows.map((r) => columns.map((c) => c.value(r) ?? ''));
}

// ──────────────────────────────────────────────────────────────
// CSV — zero dependency, Excel-friendly (UTF-8 BOM + CRLF)
// ──────────────────────────────────────────────────────────────
function escapeCsv(value: string | number): string {
  const s = String(value ?? '');
  // Quote when the cell contains a delimiter, quote, or newline.
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportCsv<T>(opts: ExportOptions<T>): void {
  const matrix: (string | number)[][] = [headerRow(opts.columns), ...bodyMatrix(opts.rows, opts.columns)];
  const csv = matrix.map((row) => row.map(escapeCsv).join(',')).join('\r\n');
  // Leading BOM so Excel opens UTF-8 (accents, Arabic) correctly.
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${opts.filename}-${dateStamp()}.csv`);
}

// ──────────────────────────────────────────────────────────────
// Excel (.xlsx) — lazy `xlsx` (SheetJS)
// ──────────────────────────────────────────────────────────────
async function exportXlsx<T>(opts: ExportOptions<T>): Promise<void> {
  const XLSX = await import('xlsx');
  const header = headerRow(opts.columns);
  const body = bodyMatrix(opts.rows, opts.columns);
  const ws = XLSX.utils.aoa_to_sheet([header, ...body]);

  // Auto-fit column widths (capped) for a clean first impression.
  ws['!cols'] = opts.columns.map((col, i) => {
    let width = col.header.length;
    for (const row of body) width = Math.max(width, String(row[i] ?? '').length);
    return { wch: Math.min(60, Math.max(10, width + 2)) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, (opts.title ?? 'Export').slice(0, 31));
  XLSX.writeFile(wb, `${opts.filename}-${dateStamp()}.xlsx`);
}

// ──────────────────────────────────────────────────────────────
// PDF — lazy `jspdf` + `jspdf-autotable`
// ──────────────────────────────────────────────────────────────
async function exportPdf<T>(opts: ExportOptions<T>): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;

  // Wide tables read better in landscape.
  const landscape = opts.columns.length > 5;
  const doc = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const title = opts.title ?? opts.filename;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(34, 26, 14);
  doc.text(title, 40, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(130, 120, 110);
  doc.text(`${opts.rows.length} ligne(s) · ${new Date().toLocaleString('fr-FR')}`, 40, 58);

  autoTable(doc, {
    head: [headerRow(opts.columns)],
    body: opts.rows.map((r) => opts.columns.map((c) => String(c.value(r) ?? ''))),
    startY: 72,
    styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [255, 152, 0], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 245, 238] },
    margin: { left: 40, right: 40 },
  });

  doc.save(`${opts.filename}-${dateStamp()}.pdf`);
}

// ──────────────────────────────────────────────────────────────
// Public entry point
// ──────────────────────────────────────────────────────────────
export async function exportData<T>(format: ExportFormat, opts: ExportOptions<T>): Promise<void> {
  if (opts.rows.length === 0) return;
  switch (format) {
    case 'csv':
      return exportCsv(opts);
    case 'xlsx':
      return exportXlsx(opts);
    case 'pdf':
      return exportPdf(opts);
  }
}
