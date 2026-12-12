import { useEffect, useState } from 'react';
import type { Result } from '../../application/result.js';
import type { DailyIntakeRow } from '../../application/intakes/find-daily-intakes.js';
import type { Intake, IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { IntakeSummary, SummaryPeriod } from '../../domain/intakes/intake-summary.js';
import type { ProductView } from '../../application/products/product-view.js';
import type { IntakeHistoryQuery } from '../../application/intakes/find-intake-history.js';
import { medicationReportPdfFilename } from '../../application/intakes/render-medication-report-pdf.js';
import {
  medicationReportFrequencyLabel,
  medicationReportIntakeStatusLabel,
  medicationReportVersionRoleLabel,
} from '../../application/intakes/medication-report-preview-labels.js';
import type { MedicationReport } from '../../domain/intakes/medication-report.js';
import {
  MEDICATION_REPORT_DISCLAIMER,
  MEDICATION_REPORT_EMPTY_HISTORY,
  MEDICATION_REPORT_SHARE_WARNING,
} from './intake-report-content.js';
import {
  REMINDER_POSTPONE_INTERVAL_MINUTES,
  type ReminderPostponeIntervalMinutes,
  type ReminderPostponement,
} from '../../application/notifications/reminder-postpone-presentation.js';

type Change = IntakeOccurrenceKey & { status: 'taken' | 'skipped' | 'pending'; actualAt?: string | null };
export type IntakeReminderView = Readonly<{ occurrence: IntakeOccurrenceKey | null; notice: string }>;
export type IntakePanel = 'today' | 'history' | 'all';

export type IntakesScreenProps = {
  onBack?: () => void;
  panel?: IntakePanel;
  onFindDaily: (date?: string) => Promise<Result<DailyIntakeRow[]>>;
  onFindHistory: (query: IntakeHistoryQuery) => Promise<Result<Intake[]>>;
  onFindSummary: (date: string, period: SummaryPeriod) => Promise<Result<IntakeSummary>>;
  onRecord: (input: Change) => Promise<Result<Intake>>;
  onCorrect: (input: Change) => Promise<Result<Intake | null>>;
  onFindProducts: () => Promise<Result<ProductView[]>>;
  onBuildMedicationReport?: (query: IntakeHistoryQuery) => Promise<Result<MedicationReport>>;
  onRenderMedicationReportPdf?: (report: MedicationReport) => Promise<Result<Uint8Array>>;
  onDownloadMedicationReportPdf?: (bytes: Uint8Array, filename: string) => Promise<Result<null>>;
  onSaveMedicationReportPdf?: (bytes: Uint8Array, filename: string) => Promise<Result<null>>;
  onShareMedicationReportPdf?: (bytes: Uint8Array, filename: string) => Promise<Result<null>>;
  medicationReportShareAvailable?: boolean;
  onPostponeReminderOccurrence?: (
    input: IntakeOccurrenceKey & { intervalMinutes: ReminderPostponeIntervalMinutes },
  ) => Promise<Result<ReminderPostponement>>;
  reminderPostponeAvailable?: boolean;
  reminder?: IntakeReminderView | null;
  foregroundVersion?: number;
};

function localDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function statusLabel(item: Intake, now: Date): string {
  if (item.status === 'taken') return 'Realizada';
  if (item.status === 'skipped') return 'Omitida';
  return new Date(item.plannedAt) <= now ? 'Sin registrar' : 'Pendiente';
}

function statusBadgeClass(item: Intake, now: Date): string {
  if (item.status === 'taken') return 'badge-success';
  if (item.status === 'skipped') return 'badge-warning';
  if (item.status === 'pending' && new Date(item.plannedAt) <= now) return 'badge-error';
  return 'badge-ghost';
}

function formatHeadingDate(isoDay: string): string {
  const date = new Date(`${isoDay}T12:00:00`);
  if (Number.isNaN(date.getTime())) return isoDay;
  return new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}
export function intakePanelErrorMessage(code: string): string {
  if (code === 'consent.required') return 'El consentimiento de privacidad no está activo. Consulta Privacidad antes de usar el panel.';
  if (code === 'intake.date_invalid' || code === 'intake.range_invalid' || code === 'report.range_too_long') {
    return code === 'report.range_too_long'
      ? 'El intervalo del informe no puede superar 366 días.'
      : 'Revisa las fechas del panel o del filtro.';
  }
  if (code === 'intake.actual_time_invalid' || code === 'local.actual_time_invalid') return 'La fecha y hora real deben ser válidas y no pueden estar en el futuro. El registro anterior se conserva.';
  if (code === 'reminder.postpone_not_allowed') return 'Esta toma ya no admite aplazar el recordatorio.';
  if (code === 'reminder.postpone_interval_invalid') return 'Elige uno de los intervalos permitidos para posponer el aviso.';
  if (code === 'notification.unavailable') return 'Posponer el aviso solo está disponible en la app Android.';
  return 'No se pudo completar la operación. Vuelve a intentarlo.';
}

function localDateTimeValue(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function validLocalDateTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || localDateTimeValue(date.toISOString()) !== value || date.getTime() > Date.now()) return null;
  return date;
}

function actualTimeLabel(value: string): string {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function PostponedReminderNotice({ postponedUntil }: { postponedUntil: string }) {
  return (
    <p className="text-sm font-medium text-primary">
      Aviso aplazado hasta: <time dateTime={postponedUntil}>{actualTimeLabel(postponedUntil)}</time>
    </p>
  );
}

export type PendingIntakePostponeActionsProps = {
  busy: boolean;
  reminderPostponeAvailable: boolean;
  onPostpone?: (intervalMinutes: ReminderPostponeIntervalMinutes) => void;
};

export type MedicationReportPreviewModalProps = {
  report: MedicationReport;
  now?: Date;
  reportBusy: boolean;
  canDownload: boolean;
  canSave: boolean;
  canShare: boolean;
  onClose: () => void;
  onDownload: () => void;
  onSave: () => void;
  onShare: () => void;
};

export function MedicationReportPreviewModal({
  report,
  now = new Date(),
  reportBusy,
  canDownload,
  canSave,
  canShare,
  onClose,
  onDownload,
  onSave,
  onShare,
}: MedicationReportPreviewModalProps) {
  return (
    <dialog className="modal modal-open" open aria-labelledby="report-preview-title">
      <article className="modal-box max-h-[90dvh] max-w-3xl space-y-4 overflow-y-auto bg-base-100">
        <header className="space-y-1 border-b border-base-300 pb-3">
          <h2 id="report-preview-title" className="text-xl font-bold text-primary">Vista previa del informe</h2>
          <p className="text-sm">Informe de medicación y suplementación · {report.fromDate} – {report.throughDate}</p>
          <p className="text-sm text-base-content/80">Generado: {formatDateTime(report.generatedAt)}</p>
        </header>
        <section className="space-y-2">
          <h3 className="font-semibold">Resumen de seguimiento</h3>
          <p className="text-sm">Realizadas {report.summary.taken} · omitidas {report.summary.skipped} · pendientes {report.summary.pending} · sin registrar {report.summary.unrecorded}</p>
          <p className="text-sm">{report.summary.completionPercent == null ? 'Sin tomas evaluables' : `${report.summary.completionPercent}% de cumplimiento`}</p>
        </section>
        <section className="space-y-2">
          <h3 className="font-semibold">Medicamentos y suplementos</h3>
          {report.scheduleSections.length ? report.scheduleSections.map((section) => (
            <div key={`${section.scheduleId}-${section.knownFrom}`} className="rounded-box border border-base-300 p-3 text-sm">
              <p className="font-medium">{section.productName}{section.concentration ? ` · ${section.concentration}` : ''}</p>
              <p>{section.snapshotDoseAmount} {section.snapshotDoseUnit} · {medicationReportFrequencyLabel(section.schedule)} · {section.schedule.times.join(', ')}</p>
              <p>Pauta {medicationReportVersionRoleLabel(section.versionRole)}</p>
            </div>
          )) : <p className="text-sm">No hay pautas que apliquen al periodo.</p>}
        </section>
        <section className="space-y-2">
          <h3 className="font-semibold">Historial detallado</h3>
          {report.historyByDate.length ? report.historyByDate.map((day) => (
            <div key={day.date} className="space-y-1">
              <p className="text-sm font-medium">{day.date}</p>
              <ul className="space-y-1 text-sm">{day.intakes.map((intake) => (
                <li key={`${intake.scheduleId}-${intake.plannedTime}`}>
                  {intake.productName} · {intake.doseAmount} {intake.doseUnit} · prevista {intake.plannedTime}
                  {intake.actualAt ? ` · real ${formatDateTime(intake.actualAt)}` : ''}
                  {' · '}{medicationReportIntakeStatusLabel(intake, now)}
                </li>
              ))}</ul>
            </div>
          )) : <p className="text-sm">{MEDICATION_REPORT_EMPTY_HISTORY}</p>}
        </section>
        <p className="text-sm italic text-base-content/80">{MEDICATION_REPORT_DISCLAIMER}</p>
        <div className="modal-action flex flex-wrap gap-2">
          {canDownload ? (
            <button type="button" className="btn btn-primary" disabled={reportBusy} onClick={onDownload}>
              Descargar PDF
            </button>
          ) : null}
          {canSave ? (
            <button type="button" className="btn btn-primary" disabled={reportBusy} onClick={onSave}>
              Guardar PDF
            </button>
          ) : null}
          {canShare ? (
            <button type="button" className="btn btn-outline btn-secondary" disabled={reportBusy} onClick={onShare}>
              Compartir PDF
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" disabled={reportBusy} onClick={onClose}>Cerrar</button>
        </div>
      </article>
      <form method="dialog" className="modal-backdrop"><button type="button" aria-label="Cerrar vista previa" onClick={onClose} /></form>
    </dialog>
  );
}

export function PendingIntakePostponeActions({
  busy, reminderPostponeAvailable, onPostpone,
}: PendingIntakePostponeActionsProps) {
  if (!reminderPostponeAvailable || !onPostpone) return null;
  return (
    <details className="inline">
      <summary className="btn btn-outline btn-secondary btn-sm">Posponer aviso</summary>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Intervalos para posponer el aviso">
        {REMINDER_POSTPONE_INTERVAL_MINUTES.map((minutes) => (
          <button
            key={minutes}
            type="button"
            className="btn btn-outline btn-secondary btn-xs"
            disabled={busy}
            onClick={() => onPostpone(minutes)}
          >
            {minutes} min
          </button>
        ))}
      </div>
    </details>
  );
}

export function IntakesScreen({
  onBack,
  panel = 'all',
  onFindDaily, onFindHistory, onFindSummary, onRecord, onCorrect, onFindProducts,
  onBuildMedicationReport, onRenderMedicationReportPdf, onDownloadMedicationReportPdf,
  onSaveMedicationReportPdf, onShareMedicationReportPdf, medicationReportShareAvailable = false,
  onPostponeReminderOccurrence, reminderPostponeAvailable = false,
  reminder = null, foregroundVersion = 0,
}: IntakesScreenProps) {
  const now = new Date();
  const today = localDay(now);
  const [selection, setSelection] = useState<{ date: string | null; reminder: IntakeReminderView | null } | null>(null);
  const selectedDate = selection?.reminder === reminder ? selection.date : reminder?.occurrence?.plannedDate;
  const day = selectedDate ?? today;
  const [daily, setDaily] = useState<DailyIntakeRow[]>([]);
  const [loadedDay, setLoadedDay] = useState<string | null>(null);
  const [history, setHistory] = useState<Intake[]>([]);
  const [products, setProducts] = useState<ProductView[]>([]);
  const [fromDate, setFromDate] = useState(today);
  const [throughDate, setThroughDate] = useState(today);
  const [productId, setProductId] = useState('');
  const [historyQuery, setHistoryQuery] = useState<IntakeHistoryQuery | null>(null);
  const [summaries, setSummaries] = useState<Partial<Record<SummaryPeriod, IntakeSummary>>>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [dayError, setDayError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingActual, setEditingActual] = useState<{ occurrence: string; value: string } | null>(null);
  const [recordVersion, setRecordVersion] = useState(0);
  const [reportPreview, setReportPreview] = useState<MedicationReport | null>(null);
  const [reportBusy, setReportBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const periods = ['day', 'week', 'month'] as const;
    void Promise.all([
      onFindDaily(day), onFindProducts(), Promise.all(periods.map((period) => onFindSummary(day, period))),
    ]).then(([dayResult, productsResult, summaryResults]) => {
      if (!active) return;
      setLoadedDay(day);
      setDaily(dayResult.ok ? dayResult.value : []);
      setDayError(dayResult.ok ? '' : dayResult.code);
      if (productsResult.ok) setProducts(productsResult.value);
      const next: Partial<Record<SummaryPeriod, IntakeSummary>> = {};
      if (dayResult.ok) periods.forEach((period, index) => {
        const result = summaryResults[index];
        if (result.ok) next[period] = result.value;
      });
      setSummaries(next);
    });
    return () => { active = false; };
  }, [day, foregroundVersion, recordVersion, reminder, onFindDaily, onFindProducts, onFindSummary]);

  useEffect(() => {
    if (!historyQuery) return;
    let active = true;
    void onFindHistory(historyQuery).then((result) => {
      if (!active) return;
      setHistory(result.ok ? result.value : []);
      setHistoryError(result.ok ? '' : result.code);
    });
    return () => { active = false; };
  }, [historyQuery, foregroundVersion, recordVersion, onFindHistory]);

  function applyHistoryFilter() {
    setHistoryQuery({ fromDate, throughDate, ...(productId ? { productId } : {}) });
  }

  function historyExportQuery(): IntakeHistoryQuery {
    return { fromDate, throughDate, ...(productId ? { productId } : {}) };
  }

  async function openReportPreview(): Promise<void> {
    if (!onBuildMedicationReport) return;
    setReportBusy(true); setError(''); setMessage('');
    const result = await onBuildMedicationReport(historyExportQuery());
    if (!result.ok) setError(result.code);
    else setReportPreview(result.value);
    setReportBusy(false);
  }

  async function deliverReportPdf(mode: 'download' | 'save' | 'share'): Promise<void> {
    if (!reportPreview || !onRenderMedicationReportPdf) return;
    if ((mode === 'share' || mode === 'save') && !window.confirm(MEDICATION_REPORT_SHARE_WARNING)) return;
    const deliver =
      mode === 'share' ? onShareMedicationReportPdf
        : mode === 'save' ? onSaveMedicationReportPdf
          : onDownloadMedicationReportPdf;
    if (!deliver) return;
    setReportBusy(true); setError(''); setMessage('');
    const rendered = await onRenderMedicationReportPdf(reportPreview);
    if (!rendered.ok) {
      setError(rendered.code);
      setReportBusy(false);
      return;
    }
    const filename = medicationReportPdfFilename(reportPreview.generatedAt);
    const delivered = await deliver(rendered.value, filename);
    if (!delivered.ok) setError(delivered.code);
    else {
      setMessage(
        mode === 'share' ? 'Informe listo para compartir.'
          : mode === 'save' ? 'Informe guardado en el dispositivo.'
            : 'Informe descargado.',
      );
    }
    setReportBusy(false);
  }

  async function change(item: Intake, status: Change['status'], correction = false, actualAt?: string): Promise<void> {
    setBusy(true); setError(''); setMessage('');
    const input: Change = { scheduleId: item.scheduleId, plannedDate: item.plannedDate, plannedTime: item.plannedTime, status, ...(actualAt ? { actualAt } : {}) };
    const result = await (correction ? onCorrect(input) : onRecord(input));
    if (!result.ok) setError(result.code);
    else {
      setMessage('Registro actualizado.');
      setEditingActual(null);
      setHistoryQuery((activeQuery) => activeQuery ?? { fromDate, throughDate, ...(productId ? { productId } : {}) });
      setRecordVersion((version) => version + 1);
    }
    setBusy(false);
  }

  async function postpone(item: DailyIntakeRow, intervalMinutes: ReminderPostponeIntervalMinutes): Promise<void> {
    if (!onPostponeReminderOccurrence) return;
    setBusy(true); setError(''); setMessage('');
    const result = await onPostponeReminderOccurrence({
      scheduleId: item.scheduleId,
      plannedDate: item.plannedDate,
      plannedTime: item.plannedTime,
      intervalMinutes,
    });
    if (!result.ok) setError(result.code);
    else {
      setMessage('Recordatorio aplazado.');
      setRecordVersion((version) => version + 1);
    }
    setBusy(false);
  }

  const visibleDaily = loadedDay === day ? daily : [];
  const completedDaily = visibleDaily.filter((item) => item.status === 'taken').length;
  const visibleSummaries = loadedDay === day ? summaries : {};
  const visibleError = error || (loadedDay === day ? dayError : '') || historyError;
  const showToday = panel === 'all' || panel === 'today';
  const showHistory = panel === 'all' || panel === 'history';
  const showDaySummaries = panel === 'all' || panel === 'today' || panel === 'history';

  function summaryCard(label: string, summary?: IntakeSummary) {
    const percent = summary?.completionPercent ?? 0;
    return <article className="card border border-base-300 bg-base-100 shadow-sm" key={label}>
      <div className="card-body gap-2 p-4"><h3 className="font-semibold">{label}</h3>
        <p className="text-2xl font-bold">{summary ? `${summary.taken} / ${summary.evaluable}` : '—'}</p>
        <p className="text-sm">Realizadas · omitidas {summary?.skipped ?? 0} · pendientes {summary?.pending ?? 0} ({summary?.unrecorded ?? 0} sin registrar)</p>
        <div className="h-3 overflow-hidden rounded-full bg-base-300" role="img" aria-label={`${label}: ${summary?.completionPercent ?? 'sin datos'} por ciento realizadas`}>
          <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
        </div><span className="text-sm">{summary?.completionPercent == null ? 'Sin tomas evaluables' : `${percent}% realizadas`}</span>
      </div></article>;
  }
  function intakeCard(item: DailyIntakeRow | Intake, allowActions: boolean, source: 'daily' | 'history') {
    const postponedUntil = source === 'daily' && 'postponedUntil' in item ? item.postponedUntil : null;
    const label = statusLabel(item, now);
    const isPending = item.status === 'pending';
    const occurrence = `${source}\u0000${item.scheduleId}\u0000${item.plannedDate}\u0000${item.plannedTime}`;
    const isEditingActual = editingActual?.occurrence === occurrence;
    const focus = reminder?.occurrence;
    const focused = source === 'daily' && focus?.scheduleId === item.scheduleId && focus.plannedDate === item.plannedDate && focus.plannedTime === item.plannedTime;
    return <li key={`${item.scheduleId}-${item.plannedDate}-${item.plannedTime}`} className={`card border border-base-300 bg-base-100 shadow-sm ${focused ? 'ring-2 ring-primary' : ''}`}>
      <div className="card-body gap-2 p-4">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{item.productName}</h3><p>{item.doseAmount} {item.doseUnit}</p></div>
          <time className="font-semibold" dateTime={item.plannedAt}>{item.plannedTime}</time></div>
        <div className="flex flex-wrap items-center gap-2"><span className={`badge ${statusBadgeClass(item, now)}`}>{label}</span><span className="text-sm">Prevista: {item.plannedDate} · {item.plannedTime}</span>{focused ? <span className="font-semibold text-primary">Ocurrencia del recordatorio</span> : null}</div>
        {postponedUntil ? <PostponedReminderNotice postponedUntil={postponedUntil} /> : null}
        {item.status === 'taken' && item.actualAt ? <p className="text-sm font-medium">Realizada: <time dateTime={item.actualAt}>{actualTimeLabel(item.actualAt)}</time></p> : null}
        {allowActions && isPending ? <div className="flex flex-wrap gap-2 pt-1">
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => void change(item, 'taken')}>Marcar realizada</button>
          <button className="btn btn-outline btn-secondary btn-sm" disabled={busy} onClick={() => void change(item, 'skipped')}>Marcar omitida</button>
          {source === 'daily' ? <PendingIntakePostponeActions
            busy={busy}
            reminderPostponeAvailable={reminderPostponeAvailable}
            onPostpone={onPostponeReminderOccurrence ? (minutes) => void postpone(item as DailyIntakeRow, minutes) : undefined}
          /> : null}
        </div> : null}
        {allowActions && !isPending ? <details className="mt-1"><summary className="cursor-pointer font-medium">Rectificar registro</summary>
          <div className="mt-2 flex flex-wrap gap-2"><button className="btn btn-outline btn-sm" disabled={busy} onClick={() => {
            if (item.status === 'taken' && item.actualAt) {
              setError(''); setEditingActual({ occurrence, value: localDateTimeValue(item.actualAt) });
            } else void change(item, 'taken', true);
          }}>Realizada</button>
            <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => void change(item, 'skipped', true)}>Omitida</button>
            <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void change(item, 'pending', true)}>Quitar registro</button></div></details> : null}
        {isEditingActual ? <form noValidate className="mt-3 space-y-2 rounded-box border border-base-300 p-3" onSubmit={(event) => {
          event.preventDefault();
          const actual = validLocalDateTime(editingActual.value);
          if (!actual) { setError('local.actual_time_invalid'); return; }
          void change(item, 'taken', true, actual.toISOString());
        }}>
          <label className="form-control"><span className="label-text">Fecha y hora real</span>
            <input type="datetime-local" className="input input-bordered" required value={editingActual.value}
              max={localDateTimeValue(now.toISOString())}
              onChange={(event) => setEditingActual({ ...editingActual, value: event.target.value })} />
          </label>
          <div className="flex gap-2"><button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Guardar rectificación</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setEditingActual(null)}>Cancelar</button></div>
        </form> : null}
      </div></li>;
  }
  const pageTitle = panel === 'history' ? 'Historial y estadísticas' : 'Hoy';
  const pageSubtitle =
    panel === 'history'
      ? 'Consulta registros, resumen y exportación PDF.'
      : 'Tú decides cuándo registrar cada toma.';

  return <main className="w-full min-h-0 bg-base-200 p-4 pb-4"><div className="mx-auto w-full max-w-2xl space-y-5">
    <header className="flex items-start justify-between gap-2">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-primary">{pageTitle}</h1>
        <p className="text-sm text-base-content/80">{pageSubtitle}</p>
        {showToday ? (
          <p className="text-lg font-semibold capitalize text-base-content">{formatHeadingDate(day)}</p>
        ) : null}
      </div>
      {onBack ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>Inicio</button>
      ) : null}
    </header>
    {showToday ? (
    <section className="space-y-3" aria-labelledby="daily-title"><div className="flex items-end justify-between gap-3"><h2 id="daily-title" className="text-xl font-semibold">Tomas del día</h2>
      <label className="form-control"><span className="label-text">Fecha</span><input aria-label="Fecha del panel" type="date" className="input input-bordered input-sm" value={day} onChange={(event) => {
        const date = event.target.value;
        setSelection({ date: date === today ? null : date, reminder });
        setEditingActual(null);
      }} /></label></div>
      {reminder ? <p role="status" className="alert alert-info">{reminder.notice}</p> : null}
      {visibleDaily.length ? <>
        <p id="daily-progress" className="text-sm">Progreso diario · {completedDaily} de {visibleDaily.length} tomas realizadas</p>
        <progress aria-labelledby="daily-progress" className="progress progress-primary w-full" value={completedDaily} max={visibleDaily.length} />
        <ul className="space-y-3">{visibleDaily.map((item) => intakeCard(item, true, 'daily'))}</ul>
      </> : <p className="rounded-box border border-base-300 bg-base-100 p-4">No hay tomas planificadas para este día.</p>}
    </section>
    ) : null}
    {showDaySummaries ? (
    <section className="space-y-3" aria-labelledby="summary-title"><h2 id="summary-title" className="text-xl font-semibold">Resumen visual</h2>
      <div className="grid gap-3 sm:grid-cols-3">{summaryCard('Día', visibleSummaries.day)}{summaryCard('Semana', visibleSummaries.week)}{summaryCard('Mes', visibleSummaries.month)}</div></section>
    ) : null}
    {showHistory ? (
    <section className="space-y-3" aria-labelledby="history-title"><h2 id="history-title" className="text-xl font-semibold">Historial</h2>
      <div className="card border border-base-300 bg-base-100"><div className="card-body grid gap-3 p-4 sm:grid-cols-2">
        <label className="form-control"><span className="label-text">Desde</span><input type="date" className="input input-bordered" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></label>
        <label className="form-control"><span className="label-text">Hasta</span><input type="date" className="input input-bordered" value={throughDate} onChange={(e) => setThroughDate(e.target.value)} /></label>
        <label className="form-control sm:col-span-2"><span className="label-text">Producto (opcional)</span><select className="select select-bordered" value={productId} onChange={(e) => setProductId(e.target.value)}><option value="">Todos</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <button className="btn btn-primary sm:col-span-2" type="button" onClick={applyHistoryFilter}>Filtrar historial</button>
        {onBuildMedicationReport ? (
          <button className="btn btn-outline btn-secondary sm:col-span-2" type="button" disabled={reportBusy || busy}
            onClick={() => void openReportPreview()}>
            {reportBusy ? 'Generando informe…' : 'Exportar informe PDF'}
          </button>
        ) : null}
      </div></div>
      <ul className="space-y-3">{history.map((item) => intakeCard(item, true, 'history'))}</ul>{history.length === 0 ? <p className="text-sm">Sin resultados para esos filtros.</p> : null}
    </section>
    ) : null}
    {reportPreview ? (
      <MedicationReportPreviewModal
        report={reportPreview}
        now={now}
        reportBusy={reportBusy}
        canDownload={Boolean(onRenderMedicationReportPdf && onDownloadMedicationReportPdf && !medicationReportShareAvailable)}
        canSave={Boolean(onRenderMedicationReportPdf && onSaveMedicationReportPdf && medicationReportShareAvailable)}
        canShare={Boolean(onRenderMedicationReportPdf && onShareMedicationReportPdf && medicationReportShareAvailable)}
        onClose={() => setReportPreview(null)}
        onDownload={() => void deliverReportPdf('download')}
        onSave={() => void deliverReportPdf('save')}
        onShare={() => void deliverReportPdf('share')}
      />
    ) : null}
    {message ? <p role="status" className="text-sm">{message}</p> : null}{visibleError ? <p role="alert" className="alert alert-error">{intakePanelErrorMessage(visibleError)}</p> : null}
  </div></main>;
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}
