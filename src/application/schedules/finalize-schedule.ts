import {
  productInactive,
  productNotFound,
  scheduleEndDateBeforeStart,
  scheduleEndDateInvalid,
  scheduleFinalizeEndInvalid,
  scheduleFinalizeNotContinuous,
  scheduleNotFound,
} from '../../domain/errors/catalog.js';
import { civilDateAt } from '../../domain/intakes/intake.js';
import { editScheduleFields, type Schedule, type ScheduleFieldInput } from '../../domain/schedules/schedule.js';
import type { Result } from '../result.js';
import { withScheduleConsent, type ScheduleProductDeps } from './schedule-access.js';
import { toScheduleView, type ScheduleView } from './schedule-view.js';

export type FinalizeScheduleCommand = Readonly<{
  id: string;
  endDate: string;
}>;

function scheduleToFieldInput(schedule: Schedule, endDate: string): ScheduleFieldInput {
  return {
    productId: schedule.productId,
    doseAmount: schedule.doseAmount,
    doseUnit: schedule.doseUnit,
    scheduleKind: schedule.scheduleKind,
    cyclePattern: schedule.cyclePattern,
    times: [...schedule.times],
    frequency: schedule.frequency,
    weekdays: [...schedule.weekdays],
    startDate: schedule.startDate,
    endDate,
  };
}

export async function finalizeSchedule(
  deps: ScheduleProductDeps & { clock: () => Date },
  command: FinalizeScheduleCommand,
): Promise<Result<ScheduleView>> {
  return withScheduleConsent(deps.consent, async () => {
    const existing = await deps.schedules.findById(command.id);
    if (existing === null) {
      return { ok: false, ...scheduleNotFound() };
    }
    if (existing.scheduleKind !== 'continuous') {
      return { ok: false, ...scheduleFinalizeNotContinuous() };
    }
    const today = civilDateAt(deps.clock());
    if (command.endDate < existing.startDate) {
      return { ok: false, ...scheduleEndDateBeforeStart() };
    }
    if (command.endDate < today) {
      return { ok: false, ...scheduleFinalizeEndInvalid() };
    }
    const updated = editScheduleFields(existing, scheduleToFieldInput(existing, command.endDate));
    if ('kind' in updated) {
      return { ok: false, ...updated };
    }
    if (updated.endDate === null || !/^\d{4}-\d{2}-\d{2}$/.test(updated.endDate)) {
      return { ok: false, ...scheduleEndDateInvalid() };
    }

    const product = await deps.products.findById(updated.productId);
    if (product === null) {
      return { ok: false, ...productNotFound() };
    }
    if (!product.active) {
      return { ok: false, ...productInactive() };
    }

    await deps.schedules.save(updated, {
      boundThroughInstantOnEndDate: command.endDate === today,
    });
    return { ok: true, value: toScheduleView(updated, product) };
  });
}