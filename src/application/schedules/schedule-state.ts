import { productNotFound, scheduleNotFound } from '../../domain/errors/catalog.js';
import type { Schedule } from '../../domain/schedules/schedule.js';
import type { Result } from '../result.js';
import { withScheduleConsent, type ScheduleProductDeps } from './schedule-access.js';
import { toScheduleView, type ScheduleView } from './schedule-view.js';

export async function changeScheduleState(
  deps: ScheduleProductDeps,
  id: string,
  transition: (schedule: Schedule) => Schedule,
): Promise<Result<ScheduleView>> {
  return withScheduleConsent(deps.consent, async () => {
    const existing = await deps.schedules.findById(id);
    if (existing === null) {
      return { ok: false, ...scheduleNotFound() };
    }
    const product = await deps.products.findById(existing.productId);
    if (product === null) {
      return { ok: false, ...productNotFound() };
    }

    const updated = transition(existing);
    if (updated !== existing) {
      await deps.schedules.save(updated);
    }
    return { ok: true, value: toScheduleView(updated, product) };
  });
}
