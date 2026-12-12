import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import type { ConsentRecord } from '../../domain/consent/consent-record.js';
import { consentRequired } from '../../domain/errors/catalog.js';
import type { IntakeRepository, IntakeScheduleSource } from '../../domain/intakes/intake-repository.js';
import type { ReminderPostponementRepository } from '../../domain/notifications/reminder-postponement-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';

export type IntakeDeps = {
  consent: ConsentRepository;
  intakes: IntakeRepository;
  schedules: IntakeScheduleSource;
  postponements?: ReminderPostponementRepository;
  clock: () => Date;
};

export async function withIntakeConsent<T>(deps: IntakeDeps, operation: (consent: ConsentRecord) => Promise<Result<T>>): Promise<Result<T>> {
  try {
    const consent = await deps.consent.findCurrent();
    if (!hasCurrentPrivacyConsent(consent)) return { ok: false, ...consentRequired() };
    return await operation(consent);
  } catch {
    return technicalUnexpected();
  }
}

export function validCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function localDate(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
