import { describe, expect, it } from 'vitest';
import { createSchedule, editScheduleFields, pauseSchedule, resumeSchedule, type ScheduleFieldInput } from './schedule.js';

const fields: ScheduleFieldInput = {
  productId: 'fictional-a',
  doseAmount: '0,12500000000000000001',
  doseUnit: ' unidad de prueba ',
  times: ['00:00', '23:59'],
  frequency: 'daily',
  startDate: '2028-02-29',
};

describe('schedule', () => {
  it('conserva la precisión decimal y las horas civiles de una pauta diaria indefinida', () => {
    expect(createSchedule('daily-1', fields)).toEqual({
      ...fields,
      id: 'daily-1',
      doseUnit: 'unidad de prueba',
      scheduleKind: 'continuous',
      cyclePattern: null,
      weekdays: [],
      endDate: null,
      status: 'active',
    });
    expect(createSchedule('daily-2', { ...fields, doseAmount: '0.12500' }))
      .toMatchObject({ doseAmount: '0.12500' });
  });

  it('acepta los días elegidos y los límites inclusivos de una pauta semanal', () => {
    const weekly = { ...fields, frequency: 'weekly', weekdays: [1, 4, 7] };
    expect(createSchedule('weekly-1', { ...weekly, endDate: fields.startDate }))
      .toMatchObject({
        frequency: 'weekly',
        scheduleKind: 'temporary',
        weekdays: [1, 4, 7],
        startDate: fields.startDate,
        endDate: fields.startDate,
      });
    expect(createSchedule('weekly-2', { ...weekly, endDate: '2028-03-15' }))
      .toMatchObject({ endDate: '2028-03-15' });
  });

  it('conserva todas las horas de una pauta puntual y descarta los campos que ya no aplican', () => {
    const once = createSchedule('once-1', { ...fields, frequency: 'once', weekdays: [1, 4], endDate: '2028-03-15' });
    expect(once).toMatchObject({
      frequency: 'once',
      scheduleKind: 'single_dose',
      cyclePattern: null,
      weekdays: [],
      startDate: fields.startDate,
      endDate: null,
      times: fields.times,
    });
    expect(createSchedule('daily-1', { ...fields, weekdays: [1, 4] })).toMatchObject({ weekdays: [] });
  });

  const invalidFields: [string, Partial<ScheduleFieldInput>, string][] = [
    ['dosis vacía', { doseAmount: '' }, 'dose_invalid'],
    ['dosis cero', { doseAmount: '0,000' }, 'dose_invalid'],
    ['dosis negativa', { doseAmount: '-1' }, 'dose_invalid'],
    ['dosis inválida', { doseAmount: '1e3' }, 'dose_invalid'],
    ['unidad vacía', { doseUnit: ' ' }, 'dose_unit_missing'],
    ['horarios vacíos', { times: [] }, 'times_invalid'],
    ['hora fuera de rango', { times: ['24:00'] }, 'times_invalid'],
    ['hora con minutos inválidos', { times: ['09:60'] }, 'times_invalid'],
    ['horarios repetidos', { times: ['09:00', '09:00'] }, 'times_repeated'],
    ['frecuencia desconocida', { frequency: 'monthly' }, 'frequency_invalid'],
    ['semana sin días', { frequency: 'weekly', weekdays: [] }, 'weekdays_invalid'],
    ['día semanal fuera de rango', { frequency: 'weekly', weekdays: [0, 8] }, 'weekdays_invalid'],
    ['día semanal repetido', { frequency: 'weekly', weekdays: [1, 1] }, 'weekdays_invalid'],
    ['inicio inexistente', { startDate: '2027-02-29' }, 'start_date_invalid'],
    ['fin vacío en una pauta temporal', { scheduleKind: 'temporary', endDate: '' }, 'end_date_required'],
    ['fin inexistente', { endDate: '2028-04-31' }, 'end_date_invalid'],
    ['fin anterior al inicio', { endDate: '2028-02-28' }, 'end_date_before_start'],
  ];

  for (const [label, change, code] of invalidFields) {
    it(`rechaza ${label}`, () => {
      expect(createSchedule('invalid', { ...fields, ...change }))
        .toEqual({ kind: 'VALIDATION', code: `schedule.${code}` });
    });
  }

  it('rechaza un ciclo semanal sin días activos coincidentes en el intervalo', () => {
    expect(createSchedule('cyclic-weekly', {
      ...fields,
      scheduleKind: 'cyclic',
      frequency: 'weekly',
      weekdays: [3],
      cyclePattern: { type: 'on_off', onDays: 2, offDays: 1 },
      startDate: '2026-03-02',
      endDate: '2026-03-04',
    })).toEqual({ kind: 'VALIDATION', code: 'schedule.cycle_invalid' });
  });

  it('mantiene la pausa al editar, con independencia del intervalo, y conserva los datos al reanudar', () => {
    const original = createSchedule('past-1', { ...fields, frequency: 'once', startDate: '2020-01-01' });
    if ('kind' in original) throw new Error('expected schedule');
    const paused = pauseSchedule(original);
    expect(paused).toEqual({ ...original, status: 'paused' });
    expect(pauseSchedule(paused)).toBe(paused);
    const edited = editScheduleFields(paused, { ...fields, frequency: 'once' });
    if ('kind' in edited) throw new Error('expected schedule');
    expect(edited).toMatchObject({ id: original.id, status: 'paused', frequency: 'once' });
    const resumed = resumeSchedule(edited);
    expect(resumed).toEqual({ ...edited, status: 'active' });
    expect(resumeSchedule(resumed)).toBe(resumed);
  });
});
