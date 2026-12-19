import type { Product } from '../../domain/products/product.js';
import type { CyclePattern, ScheduleKind } from '../../domain/schedules/schedule-kind.js';
import type { Schedule } from '../../domain/schedules/schedule.js';

export type ScheduleView = Readonly<{
  id: string;
  productId: string;
  productName: string;
  productType: Product['productType'];
  productActive: boolean;
  doseAmount: string;
  doseUnit: string;
  scheduleKind: ScheduleKind;
  cyclePattern: CyclePattern | null;
  times: readonly string[];
  frequency: Schedule['frequency'];
  weekdays: Schedule['weekdays'];
  startDate: string;
  endDate: string | null;
  status: Schedule['status'];
}>;

export function toScheduleView(schedule: Schedule, product: Product): ScheduleView {
  return {
    id: schedule.id,
    productId: schedule.productId,
    productName: product.name,
    productType: product.productType,
    productActive: product.active,
    doseAmount: schedule.doseAmount,
    doseUnit: schedule.doseUnit,
    scheduleKind: schedule.scheduleKind,
    cyclePattern: schedule.cyclePattern === null ? null : { ...schedule.cyclePattern },
    times: [...schedule.times],
    frequency: schedule.frequency,
    weekdays: [...schedule.weekdays],
    startDate: schedule.startDate,
    endDate: schedule.endDate,
    status: schedule.status,
  };
}
