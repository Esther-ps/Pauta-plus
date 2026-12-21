import { useEffect, useRef, useState } from 'react';
import type { Result } from '../../application/result.js';
import type { DailyIntakeRow } from '../../application/intakes/find-daily-intakes.js';
import type { Intake, IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { IntakeSummary, SummaryPeriod } from '../../domain/intakes/intake-summary.js';
import type { ProductView } from '../../application/products/product-view.js';
import type { ScheduleView } from '../../application/schedules/schedule-view.js';
import { scheduleKindLabel } from '../schedules/schedule-content.js';
import type { IntakeHistoryQuery } from '../../application/intakes/find-intake-history.js';
import { medicationReportPdfFilename } from '../../application/intakes/render-medication-report-pdf.js';
import {
  medicationReportIntakeStatusLabel,
  medicationReportScheduleSectionLabel,
  medicationReportVersionRoleLabel,
} from '../../application/intakes/medication-report-preview-labels.js';
import type { MedicationReport } from '../../domain/intakes/medication-report.js';
import {
  MEDICATION_REPORT_DISCLAIMER,
  MEDICATION_REPORT_EMPTY_HISTORY,
  MEDICATION_REPORT_SHARE_WARNING,
} from './intake-report-content.js';
import { PAUTA_DAILY_TAGLINE } from '../brand/brand-content.js';
import {
  formatCivilDate,
  formatInstant,
  formatWeekdayCivilDate,
  validCivilDateTimeFromDisplay,
} from '../../shared/format-civil-date.js';
import { CivilDateField, type CivilDateFieldHandle } from '../ui/CivilDateField.js';
import { CivilDateTimeField, type CivilDateTimeFieldHandle } from '../ui/CivilDateTimeField.js';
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
  onFindSchedules?: () => Promise<Result<ScheduleView[]>>;
  onRecordAsNeeded?: (input: { scheduleId: string; actualAt?: string }) => Promise<Result<Intake>>;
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
  if (item.status === 'taken') {
    return item.intakeOrigin === 'as_needed' ? 'Realizada (a demanda)' : 'Realizada';
  }
  if (item.status === 'skipped') return 'Omitida';
  return new Date(item.plannedAt) <= now ? 'Sin registrar' : 'Pendiente';
}

function intakeRowKey(item: IntakeOccurrenceKey & { occurrenceSeq?: number }): string {
  return `${item.scheduleId}\u0000${item.plannedDate}\u0000${item.plannedTime}\u0000${item.occurrenceSeq ?? 0}`;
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

export function PostponedReminderNotice({ postponedUntil }: { postponedUntil: string }) {
  return (
    <p className="text-sm font-medium text-primary">
      Aviso aplazado hasta: <time dateTime={postponedUntil}>{formatInstant(postponedUntil)}</time>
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
      <article className="modal-box max-h-[90dvh] max-w-3xl space-y-4 overflow-y-auto bg-base-100 p-5">
        <header className="space-y-1 pb-3">
          <h2 id="report-preview-title" className="pauta-text-screen-title text-base-content">
            Vista previa del informe
          </h2>
          <p className="pauta-text-support">
            Informe de medicación y suplementación · {formatCivilDate(report.fromDate)} –{' '}
            {formatCivilDate(report.throughDate)}
          </p>
          <p className="pauta-text-support">Generado: {formatInstant(report.generatedAt)}</p>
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
              <p>{section.snapshotDoseAmount} {section.snapshotDoseUnit} · {medicationReportScheduleSectionLabel(section.schedule)} · {section.schedule.times.join(', ')}</p>
              <p>Pauta {medicationReportVersionRoleLabel(section.versionRole)}</p>
            </div>
          )) : <p className="text-sm">No hay pautas que apliquen al periodo.</p>}
        </section>
        <section className="space-y-2">
          <h3 className="font-semibold">Historial detallado</h3>
          {report.historyByDate.length ? report.historyByDate.map((day) => (
            <div key={day.date} className="space-y-1">
              <p className="text-sm font-medium">{formatCivilDate(day.date)}</p>
              <ul className="space-y-1 text-sm">{day.intakes.map((intake) => (
                <li key={`${intake.scheduleId}-${intake.plannedTime}`}>
                  {intake.productName} · {intake.doseAmount} {intake.doseUnit} · prevista {intake.plannedTime}
                  {intake.actualAt ? ` · real ${formatInstant(intake.actualAt)}` : ''}
                  {' · '}{medicationReportIntakeStatusLabel(intake, now)}
                </li>
              ))}</ul>
            </div>
          )) : <p className="text-sm">{MEDICATION_REPORT_EMPTY_HISTORY}</p>}
        </section>
        <p className="text-sm italic text-base-content/80">{MEDICATION_REPORT_DISCLAIMER}</p>
        <div className="modal-action flex flex-wrap gap-2">
          {canDownload ? (
            <button type="button" className="pauta-btn-primary min-h-12" disabled={reportBusy} onClick={onDownload}>
              Descargar PDF
            </button>
          ) : null}
          {canSave ? (
            <button type="button" className="pauta-btn-primary min-h-12" disabled={reportBusy} onClick={onSave}>
              Guardar PDF
            </button>
          ) : null}
          {canShare ? (
            <button type="button" className="pauta-btn-secondary min-h-12" disabled={reportBusy} onClick={onShare}>
              Compartir PDF
            </button>
          ) : null}
          <button type="button" className="pauta-btn-ghost min-h-12" disabled={reportBusy} onClick={onClose}>
            Cerrar
          </button>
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
  panel = 'all',
  onFindDaily, onFindHistory, onFindSummary, onRecord, onCorrect, onFindProducts,
  onBuildMedicationReport, onRenderMedicationReportPdf, onDownloadMedicationReportPdf,
  onSaveMedicationReportPdf, onShareMedicationReportPdf, medicationReportShareAvailable = false,
  onPostponeReminderOccurrence, reminderPostponeAvailable = false,
  onFindSchedules, onRecordAsNeeded,
  reminder = null, foregroundVersion = 0,
}: IntakesScreenProps) {
  const now = new Date();
  const today = localDay(now);
  const showToday = panel === 'all' || panel === 'today';
  const showHistory = panel === 'all' || panel === 'history';
  const showDaySummaries = panel === 'history';
  const [selection, setSelection] = useState<{ date: string | null; reminder: IntakeReminderView | null } | null>(null);
  const selectedDate = selection?.reminder === reminder ? selection.date : reminder?.occurrence?.plannedDate;
  const day = selectedDate ?? today;
  const [daily, setDaily] = useState<DailyIntakeRow[]>([]);
  const [asNeededSchedules, setAsNeededSchedules] = useState<ScheduleView[]>([]);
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
  const actualTimeFieldRef = useRef<CivilDateTimeFieldHandle>(null);
  const [actualTimeValid, setActualTimeValid] = useState(true);
  const fromDateFieldRef = useRef<CivilDateFieldHandle>(null);
  const throughDateFieldRef = useRef<CivilDateFieldHandle>(null);
  const [fromDateValid, setFromDateValid] = useState(true);
  const [throughDateValid, setThroughDateValid] = useState(true);
  const historyFilterDatesValid = fromDateValid && throughDateValid;
  const [recordVersion, setRecordVersion] = useState(0);
  const [reportPreview, setReportPreview] = useState<MedicationReport | null>(null);
  const [reportBusy, setReportBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      onFindDaily(day),
      onFindProducts(),
      onFindSchedules?.() ?? Promise.resolve({ ok: true as const, value: [] as ScheduleView[] }),
    ]).then(([dayResult, productsResult, schedulesResult]) => {
      if (!active) return;
      setLoadedDay(day);
      setDaily(dayResult.ok ? dayResult.value : []);
      setDayError(dayResult.ok ? '' : dayResult.code);
      if (productsResult.ok) setProducts(productsResult.value);
      if (schedulesResult.ok) {
        setAsNeededSchedules(
          schedulesResult.value.filter(
            (entry) => entry.scheduleKind === 'as_needed' && entry.status === 'active' && entry.productActive,
          ),
        );
      } else {
        setAsNeededSchedules([]);
      }
    });
    return () => { active = false; };
  }, [day, foregroundVersion, recordVersion, reminder, onFindDaily, onFindProducts, onFindSchedules]);

  useEffect(() => {
    if (!showDaySummaries) {
      setSummaries({});
      return;
    }
    let active = true;
    const periods = ['day', 'week', 'month'] as const;
    void Promise.all(periods.map((period) => onFindSummary(day, period))).then((summaryResults) => {
      if (!active) return;
      const next: Partial<Record<SummaryPeriod, IntakeSummary>> = {};
      periods.forEach((period, index) => {
        const result = summaryResults[index];
        if (result.ok) next[period] = result.value;
      });
      setSummaries(next);
    });
    return () => { active = false; };
  }, [day, foregroundVersion, recordVersion, showDaySummaries, onFindSummary]);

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

  function commitHistoryFilterDates(): IntakeHistoryQuery | null {
    const committedFrom = fromDateFieldRef.current?.commit();
    const committedThrough = throughDateFieldRef.current?.commit();
    if (committedFrom === null || committedThrough === null) return null;
    return {
      fromDate: committedFrom,
      throughDate: committedThrough,
      ...(productId ? { productId } : {}),
    };
  }

  function applyHistoryFilter() {
    const query = commitHistoryFilterDates();
    if (!query) return;
    setHistoryQuery(query);
  }

  async function openReportPreview(): Promise<void> {
    if (!onBuildMedicationReport) return;
    const query = commitHistoryFilterDates();
    if (!query) return;
    setReportBusy(true); setError(''); setMessage('');
    const result = await onBuildMedicationReport(query);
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
    const input: Change = {
      scheduleId: item.scheduleId,
      plannedDate: item.plannedDate,
      plannedTime: item.plannedTime,
      occurrenceSeq: item.occurrenceSeq,
      status,
      ...(actualAt ? { actualAt } : {}),
    };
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
      occurrenceSeq: item.occurrenceSeq,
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
  const progressDaily = visibleDaily.filter(
    (item) => item.intakeOrigin !== 'as_needed' && item.scheduleKindAtRecord !== 'as_needed',
  );
  const completedDaily = progressDaily.filter((item) => item.status === 'taken').length;
  const visibleAsNeeded = loadedDay === day ? asNeededSchedules : [];
  const canRegisterAsNeeded = onRecordAsNeeded !== undefined && day <= today;

  async function registerAsNeeded(scheduleId: string): Promise<void> {
    if (!onRecordAsNeeded) return;
    setBusy(true); setError(''); setMessage('');
    const result = await onRecordAsNeeded({ scheduleId });
    if (!result.ok) setError(result.code);
    else {
      setMessage('Toma a demanda registrada.');
      setRecordVersion((version) => version + 1);
    }
    setBusy(false);
  }
  const visibleSummaries = loadedDay === day ? summaries : {};
  const visibleError = error || (loadedDay === day ? dayError : '') || historyError;

  function summaryCard(label: string, summary?: IntakeSummary) {
    const evaluable = summary?.evaluable ?? 0;
    const percent = evaluable > 0 ? (summary?.completionPercent ?? 0) : 0;
    const fillWidth = evaluable > 0 ? percent : 0;
    return (
      <article className="pauta-panel pauta-stack-2" key={label}>
        <h3>{label}</h3>
        <p className="pauta-text-hero text-[2rem]">{summary ? `${summary.taken} / ${summary.evaluable}` : '—'}</p>
        <p className="pauta-text-support">
          Realizadas · omitidas {summary?.skipped ?? 0} · pendientes {summary?.pending ?? 0} (
          {summary?.unrecorded ?? 0} sin registrar)
        </p>
        <div
          className="pauta-progress-track"
          role="img"
          aria-label={`${label}: ${summary?.completionPercent ?? 'sin datos'} por ciento realizadas`}
        >
          <div className="pauta-progress-fill" style={{ width: `${fillWidth}%` }} />
        </div>
        <span className="pauta-text-support">
          {summary?.completionPercent == null ? 'Sin tomas evaluables' : `${percent}% realizadas`}
        </span>
      </article>
    );
  }
  function intakeCard(item: DailyIntakeRow | Intake, allowActions: boolean, source: 'daily' | 'history') {
    const postponedUntil = source === 'daily' && 'postponedUntil' in item ? item.postponedUntil : null;
    const label = statusLabel(item, now);
    const isPending = item.status === 'pending';
    const occurrence = `${source}\u0000${intakeRowKey(item)}`;
    const isEditingActual = editingActual?.occurrence === occurrence;
    const focus = reminder?.occurrence;
    const focused = source === 'daily' && focus?.scheduleId === item.scheduleId && focus.plannedDate === item.plannedDate && focus.plannedTime === item.plannedTime;
    return (
      <li key={intakeRowKey(item)}>
        <article className={`pauta-ticket ${focused ? 'ring-2 ring-primary ring-offset-2 ring-offset-base-200' : ''}`}>
          <div className="pauta-ticket-main flex-col items-stretch gap-2 py-4">
            <div className="flex w-full items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="pauta-text-name wrap-anywhere">{item.productName}</p>
                <p className="pauta-text-support mt-0.5">
                  {source === 'history' ? `${formatCivilDate(item.plannedDate)} · ` : ''}
                  {item.doseAmount} {item.doseUnit} · {label}
                </p>
              </div>
            </div>
            {focused ? <p className="pauta-text-support font-medium text-primary">Ocurrencia del recordatorio</p> : null}
            {postponedUntil ? <PostponedReminderNotice postponedUntil={postponedUntil} /> : null}
            {item.status === 'taken' && item.actualAt ? (
              <p className="pauta-text-support font-medium">
                Realizada: <time dateTime={item.actualAt}>{formatInstant(item.actualAt)}</time>
              </p>
            ) : null}
            {allowActions && isPending ? (
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" className="pauta-btn-primary min-h-12 flex-1 px-3 text-sm" disabled={busy} onClick={() => void change(item, 'taken')}>
                  Marcar realizada
                </button>
                <button type="button" className="pauta-btn-secondary min-h-12 flex-1 px-3 text-sm" disabled={busy} onClick={() => void change(item, 'skipped')}>
                  Marcar omitida
                </button>
                {source === 'daily' ? (
                  <PendingIntakePostponeActions
                    busy={busy}
                    reminderPostponeAvailable={reminderPostponeAvailable}
                    onPostpone={onPostponeReminderOccurrence ? (minutes) => void postpone(item as DailyIntakeRow, minutes) : undefined}
                  />
                ) : null}
              </div>
            ) : null}
            {allowActions && !isPending ? (
              <details className="mt-1">
                <summary className="cursor-pointer pauta-text-body font-medium">Rectificar registro</summary>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="pauta-btn-secondary min-h-12 px-3 text-sm" disabled={busy} onClick={() => {
                    if (item.status === 'taken' && item.actualAt) {
                      setError('');
                      setActualTimeValid(true);
                      setEditingActual({ occurrence, value: formatInstant(item.actualAt) });
                    } else void change(item, 'taken', true);
                  }}>
                    Realizada
                  </button>
                  <button type="button" className="pauta-btn-secondary min-h-12 px-3 text-sm" disabled={busy} onClick={() => void change(item, 'skipped', true)}>
                    Omitida
                  </button>
                  <button type="button" className="pauta-btn-ghost min-h-12 px-3 text-sm" disabled={busy} onClick={() => void change(item, 'pending', true)}>
                    Quitar registro
                  </button>
                </div>
              </details>
            ) : null}
            {isEditingActual ? (
              <form
                noValidate
                className="mt-3 space-y-2 border-t border-base-content/10 pt-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  const committed = actualTimeFieldRef.current?.commit();
                  if (!committed) {
                    setError('local.actual_time_invalid');
                    return;
                  }
                  const actual = validCivilDateTimeFromDisplay(committed, now);
                  if (!actual) {
                    setError('local.actual_time_invalid');
                    return;
                  }
                  void change(item, 'taken', true, actual.toISOString());
                }}
              >
                <label className="pauta-field">
                  <span className="pauta-field-label">Fecha y hora real</span>
                  <CivilDateTimeField
                    ref={actualTimeFieldRef}
                    required
                    value={editingActual.value}
                    maxNow={now}
                    disabled={busy}
                    onValidityChange={setActualTimeValid}
                    onChange={(value) => setEditingActual({ ...editingActual, value })}
                  />
                </label>
                <div className="flex gap-2">
                  <button type="submit" className="pauta-btn-primary min-h-12 flex-1 text-sm" disabled={busy || !actualTimeValid}>
                    Guardar rectificación
                  </button>
                  <button type="button" className="pauta-btn-ghost min-h-12 text-sm" disabled={busy} onClick={() => setEditingActual(null)}>
                    Cancelar
                  </button>
                </div>
              </form>
            ) : null}
          </div>
          <div className="pauta-ticket-stub" aria-label={`Hora prevista ${item.plannedTime}`}>
            <time className="pauta-ticket-amount text-center" dateTime={item.plannedAt}>
              {item.plannedTime}
            </time>
            <span className="pauta-ticket-unit">prevista</span>
          </div>
        </article>
      </li>
    );
  }
  const pageTitle = panel === 'history' ? 'Historial y estadísticas' : 'Hoy';
  const pageSubtitle =
    panel === 'history'
      ? 'Consulta registros, resumen y exportación PDF.'
      : PAUTA_DAILY_TAGLINE;

  return <main className="w-full min-h-0 bg-base-200"><div className="pauta-page-wide space-y-5">
    <header className="pauta-screen-header space-y-2">
        <h1 className="pauta-text-screen-title">{pageTitle}</h1>
        <p className="pauta-text-support">{pageSubtitle}</p>
        {showToday ? (
          <p className="pauta-text-canvas-date capitalize">{formatWeekdayCivilDate(day)}</p>
        ) : null}
    </header>
    {showToday ? (
    <section className="space-y-3" aria-labelledby="daily-title">
      <div className="flex items-end justify-between gap-3">
        <h2 id="daily-title">Tomas del día</h2>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="pauta-text-canvas text-sm">Fecha</span>
          <CivilDateField
            aria-label="Fecha del panel"
            inputClassName="pauta-input min-h-12 w-full min-w-[10.5rem]"
            value={day}
            disabled={busy}
            onChange={(date) => {
              setSelection({ date: date === today ? null : date, reminder });
              setEditingActual(null);
            }}
          />
        </label>
      </div>
      <div className="pauta-panel pauta-stack-4">
        {reminder ? <p className="pauta-text-support" role="status">{reminder.notice}</p> : null}
        {visibleDaily.length ? (
          <>
            <p id="daily-progress" className="pauta-text-support">
              Progreso diario · {completedDaily} de {progressDaily.length} tomas realizadas
            </p>
            <div className="pauta-progress-track" aria-labelledby="daily-progress">
              <div
                className="pauta-progress-fill"
                style={{
                  width: progressDaily.length > 0 ? `${(completedDaily / progressDaily.length) * 100}%` : '0%',
                }}
              />
            </div>
            <ul className="pauta-ticket-list">{visibleDaily.map((item) => intakeCard(item, true, 'daily'))}</ul>
          </>
        ) : (
          <p className="pauta-text-support">No hay tomas planificadas para este día.</p>
        )}
        {visibleAsNeeded.length > 0 ? (
          <section className="mt-4 space-y-2 border-t border-base-content/10 pt-4" aria-labelledby="as-needed-title">
            <h3 id="as-needed-title" className="pauta-text-name text-base">A demanda</h3>
            <p className="pauta-text-support">Registra una toma cuando la necesites; no cuenta en el cumplimiento.</p>
            <ul className="space-y-2">
              {visibleAsNeeded.map((schedule) => (
                <li key={schedule.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-box border border-base-300 p-3">
                    <div className="min-w-0">
                      <p className="pauta-text-name wrap-anywhere">{schedule.productName}</p>
                      <p className="pauta-text-support">
                        {schedule.doseAmount} {schedule.doseUnit} · {scheduleKindLabel('as_needed')}
                      </p>
                    </div>
                    {canRegisterAsNeeded ? (
                      <button
                        type="button"
                        className="pauta-btn-primary min-h-12 shrink-0 text-sm"
                        disabled={busy}
                        onClick={() => void registerAsNeeded(schedule.id)}
                      >
                        Registrar toma
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </section>
    ) : null}
    {showDaySummaries ? (
    <section className="space-y-3" aria-labelledby="summary-title">
      <h2 id="summary-title">Resumen visual</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {summaryCard('Día', visibleSummaries.day)}
        {summaryCard('Semana', visibleSummaries.week)}
        {summaryCard('Mes', visibleSummaries.month)}
      </div>
    </section>
    ) : null}
    {showHistory ? (
    <section className="space-y-3" aria-labelledby="history-title">
      <h2 id="history-title">Historial</h2>
      <div className="pauta-panel grid gap-3 sm:grid-cols-2">
        <label className="pauta-field">
          <span className="pauta-field-label">Desde</span>
          <CivilDateField
            ref={fromDateFieldRef}
            value={fromDate}
            onChange={setFromDate}
            onValidityChange={setFromDateValid}
            required
            disabled={busy}
          />
        </label>
        <label className="pauta-field">
          <span className="pauta-field-label">Hasta</span>
          <CivilDateField
            ref={throughDateFieldRef}
            value={throughDate}
            onChange={setThroughDate}
            onValidityChange={setThroughDateValid}
            required
            disabled={busy}
          />
        </label>
        <label className="pauta-field sm:col-span-2">
          <span className="pauta-field-label">Producto (opcional)</span>
          <select className="pauta-select" value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">Todos</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="pauta-btn-primary sm:col-span-2"
          type="button"
          disabled={busy || !historyFilterDatesValid}
          onClick={applyHistoryFilter}
        >
          Filtrar historial
        </button>
        {onBuildMedicationReport ? (
          <button
            className="pauta-btn-secondary sm:col-span-2"
            type="button"
            disabled={reportBusy || busy || !historyFilterDatesValid}
            onClick={() => void openReportPreview()}
          >
            {reportBusy ? 'Generando informe…' : 'Exportar informe PDF'}
          </button>
        ) : null}
      </div>
      <ul className="pauta-ticket-list">{history.map((item) => intakeCard(item, true, 'history'))}</ul>
      {history.length === 0 ? <p className="pauta-text-canvas">Sin resultados para esos filtros.</p> : null}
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
    {message ? (
      <p className="pauta-text-canvas" role="status">
        {message}
      </p>
    ) : null}
    {visibleError ? (
      <p className="pauta-text-canvas text-error" role="alert">
        {intakePanelErrorMessage(visibleError)}
      </p>
    ) : null}
  </div></main>;
}
