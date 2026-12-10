import { productInactive, productNotFound } from '../../domain/errors/catalog.js';
import { createSchedule, type ScheduleFieldInput } from '../../domain/schedules/schedule.js';
import type { IdGenerator } from '../products/register-product-deps.js';
import type { Result } from '../result.js';
import { withScheduleConsent, type ScheduleProductDeps } from './schedule-access.js';
import { toScheduleView, type ScheduleView } from './schedule-view.js';

export type RegisterScheduleCommand = ScheduleFieldInput;

export type RegisterScheduleDeps = ScheduleProductDeps & {
  ids: IdGenerator;
};

export async function registerSchedule(
  deps: RegisterScheduleDeps,
  command: RegisterScheduleCommand,
): Promise<Result<ScheduleView>> {
  return withScheduleConsent(deps.consent, async () => {
    const product = await deps.products.findById(command.productId);
    if (product === null) {
      return { ok: false, ...productNotFound() };
    }
    if (!product.active) {
      return { ok: false, ...productInactive() };
    }

    const schedule = createSchedule(deps.ids.next(), command);
    if ('kind' in schedule) {
      return { ok: false, ...schedule };
    }
    await deps.schedules.save(schedule);
    return { ok: true, value: toScheduleView(schedule, product) };
  });
}
