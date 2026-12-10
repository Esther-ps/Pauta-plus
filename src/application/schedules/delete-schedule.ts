import { scheduleNotFound } from '../../domain/errors/catalog.js';
import type { Result } from '../result.js';
import { withScheduleConsent, type ScheduleAccessDeps } from './schedule-access.js';

export async function deleteSchedule(
  deps: ScheduleAccessDeps,
  command: Readonly<{ id: string }>,
): Promise<Result<void>> {
  return withScheduleConsent(deps.consent, async () => {
    if ((await deps.schedules.findById(command.id)) === null) {
      return { ok: false, ...scheduleNotFound() };
    }
    await deps.schedules.deleteById(command.id);
    return { ok: true, value: undefined };
  });
}
