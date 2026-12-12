import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  medicationReportFrequencyLabel,
  medicationReportIntakeStatusLabel,
  medicationReportVersionRoleLabel,
} from '../../domain/intakes/medication-report-labels.js';
import { intakeSummaryPlannedCount } from '../../domain/intakes/intake-summary.js';
import type { MedicationReport } from '../../domain/intakes/medication-report.js';
import type { MedicationReportRenderer } from '../../domain/reports/medication-report-renderer.js';

const BRAND_RGB: [number, number, number] = [8, 127, 112];
const DEEP_RGB: [number, number, number] = [7, 94, 84];
const POSITIVE_RGB: [number, number, number] = [34, 197, 94];
const INK_RGB: [number, number, number] = [36, 61, 56];
const MINT_RGB: [number, number, number] = [229, 245, 239];
const PAGE_MARGIN = 14;

/** Isotipo simplificado (colores planos) para cabecera PDF. Devuelve la X donde empieza el wordmark. */
function drawBrandMark(doc: jsPDF, x: number, y: number, size: number): number {
  const h = size * 0.92;
  doc.setFillColor(...BRAND_RGB);
  doc.roundedRect(x, y, size, h, 1.4, 1.4, 'F');
  doc.setFillColor(...DEEP_RGB);
  doc.rect(x, y, size, h * 0.3, 'F');
  const cx = x + size / 2;
  const cy = y + h * 0.58;
  doc.setFillColor(...DEEP_RGB);
  doc.circle(cx, cy, size * 0.17, 'F');
  doc.setDrawColor(...POSITIVE_RGB);
  doc.setLineWidth(0.55);
  doc.line(x + size * 0.3, cy, x + size * 0.4, cy + size * 0.1);
  doc.line(x + size * 0.4, cy + size * 0.1, x + size * 0.68, cy - size * 0.12);
  return x + size + 2.5;
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

function formatCivilDate(date: string): string {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' }).format(new Date(`${date}T12:00:00`));
}

function drawHeader(doc: jsPDF, report: MedicationReport): void {
  const wordmarkX = drawBrandMark(doc, PAGE_MARGIN, 9, 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...INK_RGB);
  doc.text('pauta', wordmarkX, 16);
  const plusX = wordmarkX + doc.getTextWidth('pauta') + 0.4;
  doc.setTextColor(...POSITIVE_RGB);
  doc.text('+', plusX, 16);
  doc.setDrawColor(...MINT_RGB);
  doc.setLineWidth(0.9);
  doc.line(wordmarkX, 17.8, wordmarkX + 26, 17.8);
  doc.setTextColor(...INK_RGB);
  doc.setFontSize(13);
  doc.text('Informe de medicación y suplementación', PAGE_MARGIN, 28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Generado: ${formatDateTime(report.generatedAt)}`, PAGE_MARGIN, 36);
  doc.text(`Periodo: ${formatCivilDate(report.fromDate)} – ${formatCivilDate(report.throughDate)}`, PAGE_MARGIN, 42);
  doc.setDrawColor(...DEEP_RGB);
  doc.setLineWidth(0.45);
  doc.line(PAGE_MARGIN, 45, 210 - PAGE_MARGIN, 45);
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
    headStyles: { fillColor: MINT_RGB, textColor: INK_RGB[0] },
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
    medicationReportFrequencyLabel(section.schedule),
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
    headStyles: { fillColor: MINT_RGB, textColor: INK_RGB[0] },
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
    headStyles: { fillColor: MINT_RGB, textColor: INK_RGB[0] },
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
      let y = 52;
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