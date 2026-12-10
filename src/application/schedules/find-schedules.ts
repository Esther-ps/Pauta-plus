import { productNotFound } from '../../domain/errors/catalog.js';
import type { Result } from '../result.js';
import { withScheduleConsent, type ScheduleProductDeps } from './schedule-access.js';
import { toScheduleView, type ScheduleView } from './schedule-view.js';

export async function findSchedules(deps: ScheduleProductDeps): Promise<Result<ScheduleView[]>> {
  return withScheduleConsent(deps.consent, async () => {
    const schedules = await deps.schedules.findAll();
    if (schedules.length === 0) {
      return { ok: true, value: [] };
    }

    const products = new Map((await deps.products.findAll()).map((product) => [product.id, product]));
    const views: ScheduleView[] = [];
    for (const schedule of schedules) {
      const product = products.get(schedule.productId);
      if (product === undefined) {
        return { ok: false, ...productNotFound() };
      }
      views.push(toScheduleView(schedule, product));
    }
    return { ok: true, value: views };
  });
}
