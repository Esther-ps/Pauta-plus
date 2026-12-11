import { intakeNotFound } from '../../domain/errors/catalog.js';
import type { Intake } from '../../domain/intakes/intake.js';
import type { Result } from '../result.js';
import { findReminderIntake } from './find-reminder-intake.js';
import { withIntakeConsent, type IntakeDeps } from './intake-access.js';

export async function findReminderIntakeByToken(deps: IntakeDeps, token: string): Promise<Result<Intake>> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)) {
    return { ok: false, ...intakeNotFound() };
  }
  return withIntakeConsent(deps, async () => {
    if (!deps.intakes.findReminderKey) return { ok: false, ...intakeNotFound() };
    const key = await deps.intakes.findReminderKey(token);
    if (key === null) return { ok: false, ...intakeNotFound() };
    return findReminderIntake(deps, key);
  });
}
