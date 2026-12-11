import { consentRequired, intakeDateInvalid, intakeNotFound, intakeTimeInvalid } from '../../domain/errors/catalog.js';
import { listScheduledIntakes } from '../../domain/intakes/intake.js';
import type { Intake, IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { Result } from '../result.js';
import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';
import { localDate, validCivilDate, withIntakeConsent, type IntakeDeps } from './intake-access.js';

export async function findReminderIntake(deps: IntakeDeps, key: IntakeOccurrenceKey): Promise<Result<Intake>> {
  if (!validCivilDate(key.plannedDate)) return { ok: false, ...intakeDateInvalid() };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(key.plannedTime)) return { ok: false, ...intakeTimeInvalid() };
  return withIntakeConsent(deps, async () => {
    const existing = await deps.intakes.findByKey(key);
    if (existing !== null) return { ok: true, value: existing };
    const currentConsent = await deps.consent.findCurrent();
    if (!hasCurrentPrivacyConsent(currentConsent)) return { ok: false, ...consentRequired() };
    const grantedAt = new Date(currentConsent.grantedAt);
    if (key.plannedDate < localDate(grantedAt)) return { ok: false, ...intakeNotFound() };
    const versions = await deps.schedules.findVersionsByScheduleId(key.scheduleId);
    for (const { schedule, snapshot, knownFrom, validity } of versions) {
      const candidate = listScheduledIntakes(schedule, snapshot, key.plannedDate, key.plannedDate, knownFrom, validity)
        .find((intake) => intake.plannedTime === key.plannedTime && new Date(intake.plannedAt) >= grantedAt);
      if (candidate !== undefined) {
        await deps.intakes.saveMany([candidate]);
        const saved = await deps.intakes.findByKey(key);
        if (saved !== null) return { ok: true, value: saved };
      }
    }
    return { ok: false, ...intakeNotFound() };
  });
}
