import { describe, expect, it } from 'vitest';
import {
  medicationReportScheduleKindLabel,
  medicationReportScheduleSectionLabel,
} from './medication-report-labels.js';
import type { IntakeSchedule } from './intake.js';

const continuousDaily: IntakeSchedule = {
  id: 's1',
  productId: 'p1',
  doseAmount: '1',
  doseUnit: 'unidad',
  scheduleKind: 'continuous',
  cyclePattern: null,
  times: ['08:00'],
  frequency: 'daily',
  weekdays: [],
  startDate: '2026-03-01',
  endDate: null,
  status: 'active',
};

describe('medicationReportScheduleKindLabel', () => {
  it('muestra Crónico para scheduleKind continuous', () => {
    expect(medicationReportScheduleKindLabel(continuousDaily)).toBe('Crónico');
    expect(medicationReportScheduleSectionLabel(continuousDaily)).toBe('Crónico · Diaria');
  });
});