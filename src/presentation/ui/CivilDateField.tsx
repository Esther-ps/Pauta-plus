import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  assessCivilDateDraft,
  formatCivilDateDraftInput,
} from '../../shared/civil-date-input.js';
import { formatCivilDate } from '../../shared/format-civil-date.js';
import {
  CivilDateCalendarPopover,
  initialCalendarMonth,
  type CivilMonthParts,
} from './CivilDateCalendarPopover.js';

export type CivilDateFieldHandle = {
  /** Commits the draft; returns ISO civil date or null if invalid. */
  commit: () => string | null;
};

export type CivilDateFieldProps = {
  value: string;
  onChange: (isoYmd: string) => void;
  onValidityChange?: (valid: boolean) => void;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  className?: string;
  inputClassName?: string;
  'aria-label'?: string;
};

export const CivilDateField = forwardRef<CivilDateFieldHandle, CivilDateFieldProps>(function CivilDateField(
  {
    value,
    onChange,
    onValidityChange,
    id,
    name,
    required,
    disabled,
    min,
    max,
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
  const [draft, setDraft] = useState(() => (value ? formatCivilDate(value) : ''));
  const [error, setError] = useState<string | null>(null);
  const [showError, setShowError] = useState(false);
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<CivilMonthParts>(() => initialCalendarMonth(value, min ?? ''));

  draftRef.current = draft;

  const assessOptions = { required, min, max };

  function reportValidity(valid: boolean) {
    onValidityChange?.(valid);
  }

  function applyAssessment(raw: string, announceInvalid: boolean): string | null {
    const result = assessCivilDateDraft(raw, assessOptions);
    if (result.valid) {
      setError(null);
      setShowError(false);
      lastCommittedValueRef.current = result.isoYmd;
      onChange(result.isoYmd);
      setDraft(result.display);
      reportValidity(true);
      return result.isoYmd ?? null;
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

  useImperativeHandle(ref, () => ({
    commit: () => commitDraft(true),
  }), [required, min, max, value]);

  useEffect(() => {
    if (focused || showError) return;
    if (value === lastCommittedValueRef.current) return;
    lastCommittedValueRef.current = value;
    setDraft(value ? formatCivilDate(value) : '');
    const result = assessCivilDateDraft(value ? formatCivilDate(value) : '', assessOptions);
    reportValidity(result.valid);
    setError(null);
    setShowError(false);
  }, [value, focused, showError, required, min, max]);

  useEffect(() => {
    const result = assessCivilDateDraft(draft, assessOptions);
    if (focused) {
      reportValidity(result.valid);
    }
  }, [draft, focused, required, min, max]);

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
    const formatted = formatCivilDateDraftInput(nextRaw);
    setDraft(formatted);
    const result = assessCivilDateDraft(formatted, assessOptions);
    if (result.valid) {
      setError(null);
      setShowError(false);
    } else if (showError) {
      setError(result.error);
    }
    reportValidity(result.valid);
  }

  function selectDay(isoYmd: string) {
    const result = assessCivilDateDraft(formatCivilDate(isoYmd), assessOptions);
    if (!result.valid) {
      setError(result.error);
      setShowError(true);
      reportValidity(false);
      return;
    }
    lastCommittedValueRef.current = result.isoYmd;
    onChange(result.isoYmd);
    setDraft(result.display);
    setError(null);
    setShowError(false);
    setOpen(false);
    setFocused(false);
    reportValidity(true);
  }

  const displayed = focused || showError ? draft : (value ? formatCivilDate(value) : '');
  const selectedIso = value;

  return (
    <div ref={rootRef} className={['relative', className].filter(Boolean).join(' ')} data-testid="civil-date-field">
      <div className="flex gap-2">
        <input
          id={inputId}
          data-testid="civil-date-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          className={inputClassName ?? 'pauta-input min-h-12 flex-1'}
          placeholder="DD/MM/AA"
          required={required}
          disabled={disabled}
          name={name}
          aria-label={ariaLabel}
          aria-invalid={showError && error ? true : undefined}
          aria-describedby={showError && error ? errorId : undefined}
          value={displayed}
          onFocus={() => {
            setFocused(true);
            if (!showError) {
              setDraft(value ? formatCivilDate(value) : '');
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
          onClick={() => {
            if (disabled) return;
            setViewMonth(initialCalendarMonth(value || draft || min || ''));
            setOpen((current) => !current);
          }}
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
          selectedIso={selectedIso}
          min={min}
          max={max}
          onSelectDay={selectDay}
        />
      ) : null}
    </div>
  );
});