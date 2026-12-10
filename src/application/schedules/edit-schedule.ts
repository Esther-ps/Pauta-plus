import { productInactive, productNotFound, scheduleNotFound } from '../../domain/errors/catalog.js';
import { editScheduleFields, type ScheduleFieldInput } from '../../domain/schedules/schedule.js';
import type { Result } from '../result.js';
import { withScheduleConsent, type ScheduleProductDeps } from './schedule-access.js';
import { toScheduleView, type ScheduleView } from './schedule-view.js';

export type EditScheduleCommand = ScheduleFieldInput & Readonly<{ id: string }>;

export async function editSchedule(
  deps: ScheduleProductDeps,
  command: EditScheduleCommand,
): Promise<Result<ScheduleView>> {
  return withScheduleConsent(deps.consent, async () => {
    const existing = await deps.schedules.findById(command.id);
    if (existing === null) {
      return { ok: false, ...scheduleNotFound() };
    }
    const updated = editScheduleFields(existing, command);
    if ('kind' in updated) {
      return { ok: false, ...updated };
    }

    const product = await deps.products.findById(updated.productId);
    if (product === null) {
      return { ok: false, ...productNotFound() };
    }
    if (!product.active && product.id !== existing.productId) {
      return { ok: false, ...productInactive() };
    }

    await deps.schedules.save(updated);
    return { ok: true, value: toScheduleView(updated, product) };
  });
}
