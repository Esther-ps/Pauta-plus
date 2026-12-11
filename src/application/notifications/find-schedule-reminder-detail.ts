import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';
import { consentRequired, notificationMissing } from '../../domain/errors/catalog.js';
import { technicalUnexpected, type Result } from '../result.js';
import type { ScheduleReminderData } from './reconcile-schedule-reminders.js';

export type ScheduleReminderDetail = Readonly<{
  productName: string;
  doseAmount: string;
  doseUnit: string;
}>;

export async function findScheduleReminderDetail(
  deps: ScheduleReminderData,
  scheduleId: string,
): Promise<Result<ScheduleReminderDetail>> {
  try {
    if (!hasCurrentPrivacyConsent(await deps.consent.findCurrent())) return { ok: false, ...consentRequired() };

    const schedule = await deps.schedules.findById(scheduleId);
    if (!schedule || schedule.status !== 'active') return { ok: false, ...notificationMissing() };
    const today = deps.clock();
    const civilDate = [
      String(today.getFullYear()).padStart(4, '0'),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
    const end = schedule.frequency === 'once' ? schedule.startDate : schedule.endDate;
    if (civilDate < schedule.startDate || (end !== null && civilDate > end)) {
      return { ok: false, ...notificationMissing() };
    }

    const product = await deps.products.findById(schedule.productId);
    if (!product?.active) return { ok: false, ...notificationMissing() };
    return {
      ok: true,
      value: {
        productName: product.name,
        doseAmount: schedule.doseAmount,
        doseUnit: schedule.doseUnit,
      },
    };
  } catch {
    return technicalUnexpected();
  }
}
