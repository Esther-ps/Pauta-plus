import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  assessCivilDateTimeDraft,
  civilDateTimeDisplayFromParts,
  formatCivilDateTimeDraftInput,
  readTimeFromCivilDateTimeDraft,
} from '../../shared/civil-date-input.js';
import { formatCivilDate, parseDisplayCivilDate, parseDisplayCivilDateTime } from '../../shared/format-civil-date.js';
import {
  CivilDateCalendarPopover,
  initialCalendarMonth,
  type CivilMonthParts,
} from './CivilDateCalendarPopover.js';

export type CivilDateTimeFieldHandle = {
  commit: () => string | null;
};

export type CivilDateTimeFieldProps = {
  value: string;
  onChange: (displayValue: string) => void;
  onValidityChange?: (valid: boolean) => void;
  maxNow?: Date;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  'aria-label'?: string;
};

export const CivilDateTimeField = forwardRef<CivilDateTimeFieldHandle, CivilDateTimeFieldProps>(
  function CivilDateTimeField(
    {
      value,
      onChange,
      onValidityChange,
      maxNow,
      id,
      required,
      disabled,
      className,
      inputClassName,
      'aria-label': ariaLabel,
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const calendarId = `${inputId}-calendar`;
    const rootRef = useRef<HTMLDivElement>(null);
    const draftRef = useRef('');
    const lastCommittedValueRef = useRef(value);
    const [draft, setDraft] = useState(value);
    const [error, setError] = useState<string | null>(null);
    const [showError, setShowError] = useState(false);
    const [focused, setFocused] = useState(false);
    const [open, setOpen] = useState(false);
    const [viewMonth, setViewMonth] = useState<CivilMonthParts>(() => initialCalendarMonth(''));
    const [timeHours, setTimeHours] = useState('12');
    const [timeMinutes, setTimeMinutes] = useState('00');

    draftRef.current = draft;

    const assessOptions = { required, maxNow };

    function reportValidity(valid: boolean) {
      onValidityChange?.(valid);
    }

    function applyAssessment(raw: string, announceInvalid: boolean): string | null {
      const result = assessCivilDateTimeDraft(raw, assessOptions);
      if (result.valid) {
        setError(null);
        setShowError(false);
        lastCommittedValueRef.current = result.display;
        onChange(result.display);
        setDraft(result.display);
        reportValidity(true);
        return result.display;
      }
      setError(result.error);
      if (announceInvalid) setShowError(true);
      setDraft(raw.trim() ? raw : '');
      reportValidity(false);
      return null;
    }

    function commitDraft(announceInvalid: boolean): string | null {
      return applyAssessment(draftRef.current, announceInvalid);
    }

    useImperativeHandle(
      ref,
      () => ({
        commit: () => commitDraft(true),
      }),
      [required, maxNow?.getTime(), value],
    );

    useEffect(() => {
      if (focused || showError) return;
      if (value === lastCommittedValueRef.current) return;
      lastCommittedValueRef.current = value;
      setDraft(value);
      const result = assessCivilDateTimeDraft(value, assessOptions);
      reportValidity(result.valid);
      setError(null);
      setShowError(false);
    }, [value, focused, showError, required, maxNow?.getTime()]);

    useEffect(() => {
      const result = assessCivilDateTimeDraft(draft, assessOptions);
      if (focused) {
        reportValidity(result.valid);
      }
    }, [draft, focused, required, maxNow?.getTime()]);

    useEffect(() => {
      if (!open) return undefined;
      const closeOnOutside = (event: PointerEvent) => {
        if (!rootRef.current?.contains(event.target as Node)) {
          setOpen(false);
        }
      };
      document.addEventListener('pointerdown', closeOnOutside);
      return () => document.removeEventListener('pointerdown', closeOnOutside);
    }, [open]);

    function handleDraftChange(nextRaw: string) {
      const formatted = formatCivilDateTimeDraftInput(nextRaw);
      setDraft(formatted);
      const result = assessCivilDateTimeDraft(formatted, assessOptions);
      if (result.valid) {
        setError(null);
        setShowError(false);
      } else if (showError) {
        setError(result.error);
      }
      reportValidity(result.valid);
    }

    function selectedIsoFromDraft(): string {
      const parsed = parseDisplayCivilDateTime(draft.trim());
      if (parsed) {
        const date = new Date(parsed);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      }
      const dateOnly = draft.split(',')[0]?.trim() ?? '';
      return parseDisplayCivilDate(dateOnly) ?? '';
    }

    function openCalendar() {
      if (disabled) return;
      const { hours, minutes } = readTimeFromCivilDateTimeDraft(draft || value);
      setTimeHours(String(hours).padStart(2, '0'));
      setTimeMinutes(String(minutes).padStart(2, '0'));
      const iso = selectedIsoFromDraft();
      setViewMonth(initialCalendarMonth(iso));
      setOpen((current) => !current);
    }

    function applyCalendarSelection(isoYmd: string) {
      const hours = Number.parseInt(timeHours, 10);
      const minutes = Number.parseInt(timeMinutes, 10);
      if (Number.isNaN(hours) || Number.isNaN(minutes)) {
        setError('Indica una hora válida.');
        setShowError(true);
        reportValidity(false);
        return;
      }
      const display = civilDateTimeDisplayFromParts(isoYmd, hours, minutes);
      applyAssessment(display, true);
    }

    const displayed = focused || showError ? draft : value;

    return (
      <div ref={rootRef} className={['relative', className].filter(Boolean).join(' ')} data-testid="civil-datetime-field">
        <div className="flex gap-2">
          <input
            id={inputId}
            data-testid="civil-datetime-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            className={inputClassName ?? 'pauta-input min-h-12 flex-1'}
            placeholder="DD/MM/AA, HH:mm"
            required={required}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-invalid={showError && error ? true : undefined}
            aria-describedby={showError && error ? errorId : undefined}
            value={displayed}
            onFocus={() => {
              setFocused(true);
              if (!showError) {
                setDraft(value);
              }
            }}
            onBlur={() => {
              setFocused(false);
              commitDraft(true);
            }}
            onChange={(event) => handleDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commitDraft(true);
              }
            }}
          />
          <button
            type="button"
            className="pauta-btn-secondary min-h-12 shrink-0 px-3 text-sm"
            disabled={disabled}
            aria-label="Abrir calendario"
            aria-expanded={open}
            aria-controls={calendarId}
            onClick={openCalendar}
          >
            Calendario
          </button>
        </div>
        {showError && error ? (
          <p id={errorId} className="pauta-text-support mt-1 text-error" role="alert">
            {error}
          </p>
        ) : null}
        {open ? (
          <CivilDateCalendarPopover
            id={calendarId}
            viewMonth={viewMonth}
            onViewMonthChange={setViewMonth}
            selectedIso={selectedIsoFromDraft()}
            onSelectDay={(isoYmd) => {
              applyCalendarSelection(isoYmd);
              setOpen(false);
              setFocused(false);
            }}
            footer={(
              <div className="flex flex-wrap items-end gap-2">
                <label className="pauta-field min-w-0 flex-1">
                  <span className="pauta-field-label">Hora</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="pauta-input min-h-10"
                    aria-label="Hora en formato 24 h"
                    value={timeHours}
                    maxLength={2}
                    onChange={(event) => setTimeHours(event.target.value.replace(/\D/g, '').slice(0, 2))}
                  />
                </label>
                <span className="pb-3" aria-hidden="true">:</span>
                <label className="pauta-field min-w-0 flex-1">
                  <span className="pauta-field-label">Minutos</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="pauta-input min-h-10"
                    aria-label="Minutos"
                    value={timeMinutes}
                    maxLength={2}
                    onChange={(event) => setTimeMinutes(event.target.value.replace(/\D/g, '').slice(0, 2))}
                  />
                </label>
                <button
                  type="button"
                  className="pauta-btn-primary min-h-10 px-3 text-sm"
                  onClick={() => {
                    const today = new Date();
                    const fallback = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                    applyCalendarSelection(selectedIsoFromDraft() || fallback);
                    setOpen(false);
                    setFocused(false);
                  }}
                >
                  Aplicar
                </button>
              </div>
            )}
          />
        ) : null}
      </div>
    );
  },
);