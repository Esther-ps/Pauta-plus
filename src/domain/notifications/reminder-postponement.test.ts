import { describe, expect, it } from 'vitest';
import type { Intake } from '../intakes/intake.js';
import {
  REMINDER_POSTPONE_INTERVAL_MINUTES,
  computePostponedUntil,
  isAllowedPostponeInterval,
  isPostponementActive,
  shouldDeliverPostponedReminderAlarm,
  validateReminderPostponementEligibility,
} from './reminder-postponement.js';

const pendingIntake: Intake = {
  scheduleId: 'schedule-1',
  plannedDate: '2026-03-02',
  plannedTime: '08:00',
  occurrenceSeq: 0,
  plannedAt: '2026-03-02T08:00:00.000Z',
  actualAt: null,
  status: 'pending',
  productId: 'product-1',
  productName: 'Producto ficticio',
  doseAmount: '1',
  doseUnit: 'unidad',
  intakeOrigin: 'scheduled',
  scheduleKindAtRecord: 'continuous',
};

describe('reminder postponement domain', () => {
  it('acepta solo los intervalos fijos del producto', () => {
    for (const minutes of REMINDER_POSTPONE_INTERVAL_MINUTES) {
      expect(isAllowedPostponeInterval(minutes)).toBe(true);
    }
    expect(isAllowedPostponeInterval(7)).toBe(false);
    expect(isAllowedPostponeInterval(60)).toBe(false);
  });

  it('calcula postponedUntil sumando minutos al reloj', () => {
    const now = new Date('2026-03-02T10:15:00.000Z');
    expect(computePostponedUntil(now, 5, '2026-03-02T08:00:00.000Z')).toBe('2026-03-02T10:20:00.000Z');
    expect(computePostponedUntil(now, 30, '2026-03-02T08:00:00.000Z')).toBe('2026-03-02T10:45:00.000Z');
  });

  it('no programa el aviso antes de la hora prevista original de la toma', () => {
    const plannedAt = '2026-03-02T08:00:00.000Z';
    const now = new Date('2026-03-02T07:00:00.000Z');
    expect(computePostponedUntil(now, 5, plannedAt)).toBe('2026-03-02T08:00:00.000Z');
    expect(computePostponedUntil(now, 30, plannedAt)).toBe('2026-03-02T08:00:00.000Z');
  });

  it('exige intake pendiente, pauta activa y producto activo', () => {
    expect(validateReminderPostponementEligibility(null, { status: 'active', scheduleKind: 'continuous' }, true)).toMatchObject({
      code: 'intake.not_found',
    });
    expect(validateReminderPostponementEligibility(
      { ...pendingIntake, status: 'taken' },
      { status: 'active', scheduleKind: 'continuous' },
      true,
    )).toMatchObject({ code: 'reminder.postpone_not_allowed' });
    expect(validateReminderPostponementEligibility(pendingIntake, { status: 'paused', scheduleKind: 'continuous' }, true))
      .toMatchObject({ code: 'reminder.postpone_not_allowed' });
    expect(validateReminderPostponementEligibility(pendingIntake, null, true))
      .toMatchObject({ code: 'reminder.postpone_not_allowed' });
    expect(validateReminderPostponementEligibility(pendingIntake, { status: 'active', scheduleKind: 'continuous' }, false))
      .toMatchObject({ code: 'reminder.postpone_not_allowed' });
    expect(validateReminderPostponementEligibility(pendingIntake, { status: 'active', scheduleKind: 'continuous' }, true)).toBeNull();
  });

  it('valida la entrega del aviso aplazado con precisión de milisegundos', () => {
    const postponedUntil = '2026-03-02T10:15:00.123Z';
    const dueMs = Date.parse(postponedUntil);
    expect(shouldDeliverPostponedReminderAlarm(dueMs, postponedUntil, new Date(dueMs - 1))).toBe(false);
    expect(shouldDeliverPostponedReminderAlarm(dueMs, postponedUntil, new Date(dueMs))).toBe(true);
    expect(shouldDeliverPostponedReminderAlarm(dueMs, postponedUntil, new Date(dueMs + 500))).toBe(true);
    expect(shouldDeliverPostponedReminderAlarm(dueMs - 1, postponedUntil, new Date(dueMs))).toBe(false);
  });

  it('considera activo un aplazamiento cuyo instante es posterior al reloj', () => {
    const postponement = {
      scheduleId: 'schedule-1',
      plannedDate: '2026-03-02',
      plannedTime: '08:00',
      postponedUntil: '2026-03-02T10:20:00.000Z',
    };
    expect(isPostponementActive(postponement, new Date('2026-03-02T10:19:59.999Z'))).toBe(true);
    expect(isPostponementActive(postponement, new Date('2026-03-02T10:20:00.000Z'))).toBe(false);
  });
});