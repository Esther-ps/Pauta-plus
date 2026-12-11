import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import { listScheduledIntakes } from '../../domain/intakes/intake.js';
import type { IntakeRepository, IntakeScheduleSource } from '../../domain/intakes/intake-repository.js';
import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';
import { localDate } from './intake-access.js';

export async function ensureIntakesThrough(
  intakes: IntakeRepository,
  schedules: IntakeScheduleSource,
  consent: ConsentRepository,
  throughDate: string,
  fromDate: string,
): Promise<void> {
  const consentRecord = await consent.findCurrent();
  if (!hasCurrentPrivacyConsent(consentRecord)) return;
  const consentDate = localDate(new Date(consentRecord.grantedAt));
  if (fromDate > throughDate) return;
  const records = await schedules.findAll();
  for (const record of records) {
    const knownFrom = record.knownFrom > consentDate ? record.knownFrom : consentDate;
    const from = fromDate > knownFrom ? fromDate : knownFrom;
    if (from > throughDate) continue;
    const grantedAt = new Date(consentRecord.grantedAt).getTime();
    const candidates = listScheduledIntakes(record.schedule, record.snapshot, from, throughDate, knownFrom, record.validity)
      .filter((candidate) => new Date(candidate.plannedAt).getTime() >= grantedAt);
    const missing = [];
    for (const candidate of candidates) {
      if (await intakes.findByKey(candidate) === null) missing.push(candidate);
    }
    if (missing.length > 0) await intakes.saveMany(missing);
  }
}
