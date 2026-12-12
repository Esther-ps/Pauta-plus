import type { IntakeOccurrenceKey } from '../intakes/intake.js';
import type { ReminderPostponement } from './reminder-postponement.js';

export type ReminderPostponementRepository = {
  findAll(): Promise<readonly ReminderPostponement[]>;
  findAllActive(now: Date): Promise<readonly ReminderPostponement[]>;
  findByOccurrence(key: IntakeOccurrenceKey): Promise<ReminderPostponement | null>;
  save(postponement: ReminderPostponement): Promise<void>;
  deleteByOccurrence(key: IntakeOccurrenceKey): Promise<void>;
  deleteAll(): Promise<void>;
};