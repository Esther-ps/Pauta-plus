import type { Intake, IntakeOccurrenceKey, ScheduleValidity } from './intake.js';

export type IntakeHistoryFilter = Readonly<{ fromDate: string; throughDate: string; productId?: string }>;

export type IntakeRepository = {
  findByKey(key: IntakeOccurrenceKey): Promise<Intake | null>;
  findReminderKey?(token: string): Promise<IntakeOccurrenceKey | null>;
  findByDate(date: string): Promise<Intake[]>;
  findHistory(filter: IntakeHistoryFilter): Promise<Intake[]>;
  save(intake: Intake): Promise<void>;
  saveMany(intakes: readonly Intake[]): Promise<void>;
  deleteByKey(key: IntakeOccurrenceKey): Promise<void>;
};

export type IntakeScheduleSource = {
  findAll(): Promise<readonly IntakeScheduleRecord[]>;
  findVersionsByScheduleId(id: string): Promise<readonly IntakeScheduleRecord[]>;
};

import type { IntakeSchedule, IntakeSnapshot } from './intake.js';
export type IntakeScheduleRecord = Readonly<{
  schedule: IntakeSchedule;
  snapshot: IntakeSnapshot;
  knownFrom: string;
  validity: readonly ScheduleValidity[];
}>;
