import { compareIsoYmd } from './civil-calendar.js';
import { formatCivilDate, formatInstant, parseDisplayCivilDate, parseDisplayCivilDateTime } from './format-civil-date.js';

export type CivilDateFieldMessages = {
  required: string;
  format: string;
  beforeMin: string;
  afterMax: string;
};

export const DEFAULT_CIVIL_DATE_MESSAGES: CivilDateFieldMessages = {
  required: 'Introduce una fecha.',
  format: 'Usa el formato DD/MM/AA.',
  beforeMin: 'La fecha es anterior al mínimo permitido.',
  afterMax: 'La fecha es posterior al máximo permitido.',
};

export type CivilDateTimeFieldMessages = {
  required: string;
  format: string;
  future: string;
};

export const DEFAULT_CIVIL_DATETIME_MESSAGES: CivilDateTimeFieldMessages = {
  required: 'Introduce fecha y hora.',
  format: 'Usa el formato DD/MM/AA, HH:mm.',
  future: 'La fecha y hora no pueden estar en el futuro.',
};

/** Inserts slashes while typing digits (Android-friendly numeric keyboard). */
export function formatCivilDateDraftInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 6);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Inserts separators for DD/MM/AA, HH:mm from digits only. */
export function formatCivilDateTimeDraftInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  const datePart = formatCivilDateDraftInput(digits.slice(0, 6));
  if (digits.length <= 6) return datePart;
  const hour = digits.slice(6, 8);
  const minute = digits.slice(8, 10);
  if (!hour) return datePart;
  if (!minute) return `${datePart}, ${hour}`;
  return `${datePart}, ${hour}:${minute}`;
}

export type CivilDateAssessOptions = {
  required?: boolean;
  min?: string;
  max?: string;
  messages?: CivilDateFieldMessages;
};

export type CivilDateAssessResult =
  | { valid: true; isoYmd: string; display: string }
  | { valid: false; error: string };

export function assessCivilDateDraft(raw: string, options: CivilDateAssessOptions = {}): CivilDateAssessResult {
  const messages = options.messages ?? DEFAULT_CIVIL_DATE_MESSAGES;
  const trimmed = raw.trim();
  if (!trimmed) {
    if (options.required) return { valid: false, error: messages.required };
    return { valid: true, isoYmd: '', display: '' };
  }
  const isoYmd = parseDisplayCivilDate(trimmed);
  if (!isoYmd) return { valid: false, error: messages.format };
  if (options.min && compareIsoYmd(isoYmd, options.min) < 0) {
    return { valid: false, error: messages.beforeMin };
  }
  if (options.max && compareIsoYmd(isoYmd, options.max) > 0) {
    return { valid: false, error: messages.afterMax };
  }
  return { valid: true, isoYmd, display: formatCivilDate(isoYmd) };
}

export type CivilDateTimeAssessOptions = {
  required?: boolean;
  maxNow?: Date;
  messages?: CivilDateTimeFieldMessages;
};

export type CivilDateTimeAssessResult =
  | { valid: true; iso: string; display: string }
  | { valid: false; error: string };

export function assessCivilDateTimeDraft(raw: string, options: CivilDateTimeAssessOptions = {}): CivilDateTimeAssessResult {
  const messages = options.messages ?? DEFAULT_CIVIL_DATETIME_MESSAGES;
  const trimmed = raw.trim();
  if (!trimmed) {
    if (options.required) return { valid: false, error: messages.required };
    return { valid: true, iso: '', display: '' };
  }
  const iso = parseDisplayCivilDateTime(trimmed);
  if (!iso) return { valid: false, error: messages.format };
  if (options.maxNow) {
    const instant = new Date(iso);
    if (instant.getTime() > options.maxNow.getTime()) {
      return { valid: false, error: messages.future };
    }
  }
  return { valid: true, iso, display: formatInstant(iso) };
}

export function civilDateTimeDisplayFromParts(isoYmd: string, hours: number, minutes: number): string {
  return `${formatCivilDate(isoYmd)}, ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function readTimeFromCivilDateTimeDraft(raw: string): { hours: number; minutes: number } {
  const parsed = parseDisplayCivilDateTime(raw.trim());
  if (parsed) {
    const date = new Date(parsed);
    return { hours: date.getHours(), minutes: date.getMinutes() };
  }
  const match = /,\s*(\d{1,2}):(\d{2})\s*$/.exec(raw);
  if (match) {
    return {
      hours: Number.parseInt(match[1], 10),
      minutes: Number.parseInt(match[2], 10),
    };
  }
  return { hours: 12, minutes: 0 };
}