import { describe, expect, it } from 'vitest';
import {
  assessCivilDateDraft,
  assessCivilDateTimeDraft,
  formatCivilDateDraftInput,
  formatCivilDateTimeDraftInput,
} from './civil-date-input.js';

describe('formatCivilDateDraftInput', () => {
  it('inserts slashes as digits are typed', () => {
    expect(formatCivilDateDraftInput('1')).toBe('1');
    expect(formatCivilDateDraftInput('1912')).toBe('19/12');
    expect(formatCivilDateDraftInput('191226')).toBe('19/12/26');
    expect(formatCivilDateDraftInput('19/12/26')).toBe('19/12/26');
  });
});

describe('formatCivilDateTimeDraftInput', () => {
  it('inserts date and time separators for numeric entry', () => {
    expect(formatCivilDateTimeDraftInput('1912261430')).toBe('19/12/26, 14:30');
  });
});

describe('assessCivilDateDraft', () => {
  it('accepts valid civil dates and rejects invalid ones', () => {
    expect(assessCivilDateDraft('19/12/26', { required: true }).valid).toBe(true);
    expect(assessCivilDateDraft('31/02/26', { required: true }).valid).toBe(false);
    expect(assessCivilDateDraft('', { required: true }).valid).toBe(false);
    const beforeMin = assessCivilDateDraft('01/01/26', { min: '2026-06-01' });
    expect(beforeMin.valid).toBe(false);
    if (!beforeMin.valid) expect(beforeMin.error).toContain('mínimo');
  });
});

describe('assessCivilDateTimeDraft', () => {
  it('rejects future instants when maxNow is set', () => {
    const now = new Date(2026, 11, 19, 12, 0, 0, 0);
    expect(assessCivilDateTimeDraft('19/12/26, 11:59', { required: true, maxNow: now }).valid).toBe(true);
    expect(assessCivilDateTimeDraft('19/12/26, 12:01', { required: true, maxNow: now }).valid).toBe(false);
    expect(assessCivilDateTimeDraft('not-a-date', { required: true }).valid).toBe(false);
  });
});