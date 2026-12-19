import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  medicationReportIntakeStatusLabel,
  medicationReportScheduleSectionLabel,
  medicationReportVersionRoleLabel,
} from '../../domain/intakes/medication-report-labels.js';
import { intakeSummaryPlannedCount } from '../../domain/intakes/intake-summary.js';
import type { MedicationReport } from '../../domain/intakes/medication-report.js';
import type { MedicationReportRenderer } from '../../domain/reports/medication-report-renderer.js';
import { MEDICATION_REPORT_BRAND } from './medication-report-brand-colors.js';

const TILE_RGB = MEDICATION_REPORT_BRAND.tile;
const DEEP_RGB = MEDICATION_REPORT_BRAND.deep;
const MARK_ACCENT_RGB = MEDICATION_REPORT_BRAND.markAccent;
const WORDMARK_ACCENT_RGB = MEDICATION_REPORT_BRAND.wordmarkAccent;
const INK_RGB = MEDICATION_REPORT_BRAND.ink;
const TABLE_HEADER_RGB = MEDICATION_REPORT_BRAND.tableHeader;
const PAGE_MARGIN = 14;

const PDF_MARK_MM = 11;

/** Tile + «p» + «+» (mismas proporciones que `public/brand/pauta-mark.svg`). */
function drawBrandMarkTile(doc: jsPDF, originX: number, originY: number, markMm: number): void {
  const s = markMm / 108;
  const tileX = originX + 26 * s;
  const tileY = originY + 26 * s;
  const tileW = 56 * s;
  const tileH = 56 * s;
  const radius = 10 * s;

  doc.setFillColor(...TILE_RGB);
  doc.roundedRect(tileX, tileY, tileW, tileH, radius, radius, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.2 * (markMm / 11));
  doc.setTextColor(255, 255, 255);
  doc.text('p', tileX + 13 * s, tileY + 47 * s);
  doc.setFontSize(6.1 * (markMm / 11));
  doc.setTextColor(...MARK_ACCENT_RGB);
  doc.text('+', tileX + 37 * s, tileY + 23 * s);
}

/** Lockup horizontal: isotipo + wordmark «pauta+». Devuelve la X tras el wordmark. */
function drawBrandLockup(doc: jsPDF, x: number, y: number): number {
  drawBrandMarkTile(doc, x, y, PDF_MARK_MM);

  const wordmarkX = x + PDF_MARK_MM + 3;
  const wordmarkY = y + PDF_MARK_MM * 0.74;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...TILE_RGB);
  doc.text('pauta', wordmarkX, wordmarkY);
  const plusX = wordmarkX + doc.getTextWidth('pauta') + 0.6;
  doc.setTextColor(...WORDMARK_ACCENT_RGB);
  doc.text('+', plusX, wordmarkY);
  return plusX + doc.getTextWidth('+');
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

function formatCivilDate(date: string): string {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' }).format(new Date(`${date}T12:00:00`));
}

function drawHeader(doc: jsPDF, report: MedicationReport): void {
  drawBrandLockup(doc, PAGE_MARGIN, 10);

  doc.setTextColor(...INK_RGB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Informe de medicación y suplementación', PAGE_MARGIN, 31);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Generado: ${formatDateTime(report.generatedAt)}`, PAGE_MARGIN, 38);
  doc.text(`Periodo: ${formatCivilDate(report.fromDate)} – ${formatCivilDate(report.throughDate)}`, PAGE_MARGIN, 44);
  doc.setDrawColor(...DEEP_RGB);
  doc.setLineWidth(0.45);
  doc.line(PAGE_MARGIN, 48, 210 - PAGE_MARGIN, 48);
}

function addPageNumbers(doc: jsPDF): void {
  const total = doc.getNumberOfPages();
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text(`Página ${page} de ${total}`, 210 - PAGE_MARGIN, 287, { align: 'right' });
  }
}

function renderSummary(doc: jsPDF, report: MedicationReport, startY: number): number {
  const { summary } = report;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...INK_RGB);
  doc.text('Resumen de seguimiento', PAGE_MARGIN, startY);
  autoTable(doc, {
    startY: startY + 4,
    head: [['Concepto', 'Valor']],
    body: [
      ['Tomas previstas en el periodo', String(intakeSummaryPlannedCount(summary))],
      ['Tomas realizadas', String(summary.taken)],
      ['Tomas omitidas', String(summary.skipped)],
      ['Tomas pendientes', String(summary.pending)],
      ['Tomas vencidas sin registrar', String(summary.unrecorded)],
      ['Tomas evaluables', String(summary.evaluable)],
      ['Porcentaje de cumplimiento', summary.completionPercent == null ? 'Sin tomas evaluables' : `${summary.completionPercent}%`],
    ],
    theme: 'grid',
    showHead: 'everyPage',
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: TABLE_HEADER_RGB, textColor: INK_RGB[0] },
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
  });
  return (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
}

function renderSchedules(doc: jsPDF, report: MedicationReport, startY: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Medicamentos y suplementos', PAGE_MARGIN, startY);
  if (report.scheduleSections.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('No hay pautas que apliquen al periodo seleccionado.', PAGE_MARGIN, startY + 6);
    return startY + 12;
  }
  const body = report.scheduleSections.map((section) => [
    section.productName,
    section.concentration ?? '—',
    `${section.snapshotDoseAmount} ${section.snapshotDoseUnit}`,
    medicationReportScheduleSectionLabel(section.schedule),
    section.schedule.times.join(', '),
    medicationReportVersionRoleLabel(section.versionRole),
  ]);
  autoTable(doc, {
    startY: startY + 4,
    head: [['Nombre', 'Concentración', 'Dosis', 'Frecuencia', 'Horarios', 'Pauta']],
    body,
    theme: 'grid',
    showHead: 'everyPage',
    styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { fillColor: TABLE_HEADER_RGB, textColor: INK_RGB[0] },
    columnStyles: { 0: { cellWidth: 38 } },
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
  });
  return (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
}

function renderHistory(doc: jsPDF, report: MedicationReport, startY: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Historial detallado', PAGE_MARGIN, startY);
  const now = new Date(report.generatedAt);
  const rows: string[][] = [];
  for (const day of report.historyByDate) {
    for (const intake of day.intakes) {
      rows.push([
        formatCivilDate(day.date),
        intake.productName,
        `${intake.doseAmount} ${intake.doseUnit}`,
        intake.plannedTime,
        intake.actualAt ? formatDateTime(intake.actualAt) : '—',
        medicationReportIntakeStatusLabel(intake, now),
      ]);
    }
  }
  if (rows.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('No hay tomas registradas en el periodo seleccionado.', PAGE_MARGIN, startY + 6);
    return startY + 12;
  }
  autoTable(doc, {
    startY: startY + 4,
    head: [['Fecha', 'Producto', 'Dosis', 'Hora prevista', 'Hora real', 'Estado']],
    body: rows,
    theme: 'grid',
    showHead: 'everyPage',
    styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { fillColor: TABLE_HEADER_RGB, textColor: INK_RGB[0] },
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
  });
  return (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
}

function renderDisclaimer(doc: jsPDF, startY: number): void {
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  const text = 'Este informe se ha generado a partir de los datos registrados por el usuario en pauta+. No constituye una prescripción médica ni una valoración clínica.';
  const lines = doc.splitTextToSize(text, 210 - PAGE_MARGIN * 2);
  doc.text(lines, PAGE_MARGIN, startY);
}

export function createJsPdfMedicationReportRenderer(): MedicationReportRenderer {
  return {
    async render(report: MedicationReport): Promise<Uint8Array> {
      const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      drawHeader(doc, report);
      let y = 55;
      y = renderSummary(doc, report, y);
      y = renderSchedules(doc, report, y);
      if (y > 250) {
        doc.addPage();
        y = 20;
      }
      y = renderHistory(doc, report, y);
      if (y > 265) {
        doc.addPage();
        y = 20;
      }
      renderDisclaimer(doc, y + 4);
      addPageNumbers(doc);
      return new Uint8Array(doc.output('arraybuffer'));
    },
  };
}