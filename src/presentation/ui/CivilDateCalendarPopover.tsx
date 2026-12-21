import type { ReactNode } from 'react';
import {
  addMonths,
  buildMonthGrid,
  compareIsoYmd,
  monthLabelEs,
  parseIsoYmd,
  type CivilMonthParts,
} from '../../shared/civil-calendar.js';

export type { CivilMonthParts };
import { formatCivilDate } from '../../shared/format-civil-date.js';

const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

export type CivilDateCalendarPopoverProps = {
  id: string;
  viewMonth: CivilMonthParts;
  onViewMonthChange: (month: CivilMonthParts) => void;
  selectedIso: string;
  min?: string;
  max?: string;
  onSelectDay: (isoYmd: string) => void;
  footer?: ReactNode;
};

function monthFromIso(isoYmd: string): CivilMonthParts {
  const parts = parseIsoYmd(isoYmd);
  if (parts) return { year: parts.year, month: parts.month };
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function initialCalendarMonth(isoYmd: string, fallbackMin = ''): CivilMonthParts {
  return monthFromIso(isoYmd || fallbackMin);
}

function isIsoAllowed(iso: string, min?: string, max?: string): boolean {
  if (min && compareIsoYmd(iso, min) < 0) return false;
  if (max && compareIsoYmd(iso, max) > 0) return false;
  return true;
}

export function CivilDateCalendarPopover({
  id,
  viewMonth,
  onViewMonthChange,
  selectedIso,
  min,
  max,
  onSelectDay,
  footer,
}: CivilDateCalendarPopoverProps) {
  const grid = buildMonthGrid(viewMonth);

  return (
    <div
      id={id}
      role="dialog"
      aria-label="Seleccionar fecha"
      className="absolute right-0 z-20 mt-2 w-[18rem] rounded-box border border-base-300 bg-base-100 p-3 shadow-lg"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          className="pauta-btn-ghost min-h-10 px-2 text-sm"
          aria-label="Mes anterior"
          onClick={() => onViewMonthChange(addMonths(viewMonth, -1))}
        >
          ‹
        </button>
        <p className="pauta-text-body text-sm font-medium capitalize">{monthLabelEs(viewMonth)}</p>
        <button
          type="button"
          className="pauta-btn-ghost min-h-10 px-2 text-sm"
          aria-label="Mes siguiente"
          onClick={() => onViewMonthChange(addMonths(viewMonth, 1))}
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
          const selected = selectedIso === cell.iso;
          const disabledDay = !isIsoAllowed(cell.iso, min, max);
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
              onClick={() => onSelectDay(cell.iso)}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
      {footer ? <div className="mt-3 border-t border-base-content/10 pt-3">{footer}</div> : null}
    </div>
  );
}