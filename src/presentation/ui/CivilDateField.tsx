import { useEffect, useId, useRef, useState } from 'react';
import {
  addMonths,
  buildMonthGrid,
  compareIsoYmd,
  monthLabelEs,
  parseIsoYmd,
  type CivilMonthParts,
} from '../../shared/civil-calendar.js';
import { formatCivilDate, parseDisplayCivilDate } from '../../shared/format-civil-date.js';

const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

function monthFromIso(isoYmd: string): CivilMonthParts {
  const parts = parseIsoYmd(isoYmd);
  if (parts) {
    return { year: parts.year, month: parts.month };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export type CivilDateFieldProps = {
  value: string;
  onChange: (isoYmd: string) => void;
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

export function CivilDateField({
  value,
  onChange,
  id,
  name,
  required,
  disabled,
  min,
  max,
  className,
  inputClassName,
  'aria-label': ariaLabel,
}: CivilDateFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const calendarId = `${inputId}-calendar`;
  const rootRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<CivilMonthParts>(() => monthFromIso(value));

  useEffect(() => {
    if (!focused) {
      setDraft(value ? formatCivilDate(value) : '');
    }
  }, [value, focused]);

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

  function isIsoAllowed(iso: string): boolean {
    if (min && compareIsoYmd(iso, min) < 0) return false;
    if (max && compareIsoYmd(iso, max) > 0) return false;
    return true;
  }

  function commitDraft(raw: string) {
    if (!raw.trim()) {
      onChange('');
      setDraft('');
      return;
    }
    const iso = parseDisplayCivilDate(raw);
    if (!iso || !isIsoAllowed(iso)) {
      setDraft(value ? formatCivilDate(value) : '');
      return;
    }
    onChange(iso);
    setDraft(formatCivilDate(iso));
  }

  function selectDay(iso: string) {
    if (!isIsoAllowed(iso)) return;
    onChange(iso);
    setDraft(formatCivilDate(iso));
    setOpen(false);
    setFocused(false);
  }

  const displayed = focused ? draft : (value ? formatCivilDate(value) : '');
  const grid = buildMonthGrid(viewMonth);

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
          value={displayed}
          onFocus={() => {
            setFocused(true);
            setDraft(value ? formatCivilDate(value) : '');
          }}
          onBlur={() => {
            setFocused(false);
            commitDraft(draft);
          }}
          onChange={(event) => setDraft(event.target.value)}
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
            setViewMonth(monthFromIso(value || min || ''));
            setOpen((current) => !current);
          }}
        >
          Calendario
        </button>
      </div>
      {open ? (
        <div
          id={calendarId}
          role="dialog"
          aria-label="Seleccionar fecha"
          className="absolute right-0 z-20 mt-2 w-[18rem] rounded-box border border-base-300 bg-base-100 p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <button
              type="button"
              className="pauta-btn-ghost min-h-10 px-2 text-sm"
              aria-label="Mes anterior"
              onClick={() => setViewMonth((current) => addMonths(current, -1))}
            >
              ‹
            </button>
            <p className="pauta-text-body text-sm font-medium capitalize">{monthLabelEs(viewMonth)}</p>
            <button
              type="button"
              className="pauta-btn-ghost min-h-10 px-2 text-sm"
              aria-label="Mes siguiente"
              onClick={() => setViewMonth((current) => addMonths(current, 1))}
            >
              ›
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-base-content/70">
            {WEEKDAY_SHORT.map((label) => (
              <span key={label} className="py-1">
                {label}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {grid.map((cell, index) => {
              if (!cell) {
                return <span key={`empty-${index}`} aria-hidden="true" />;
              }
              const selected = value === cell.iso;
              const disabledDay = !isIsoAllowed(cell.iso);
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={disabledDay}
                  aria-label={formatCivilDate(cell.iso)}
                  aria-pressed={selected}
                  className={[
                    'min-h-9 rounded-btn',
                    selected ? 'bg-primary text-primary-content' : 'hover:bg-base-200',
                    disabledDay ? 'cursor-not-allowed opacity-40' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => selectDay(cell.iso)}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}