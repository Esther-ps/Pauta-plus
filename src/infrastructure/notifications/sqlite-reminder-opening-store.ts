import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

export type ReminderOpeningOccurrence = {
  scheduleId: string;
  plannedDate: string;
  plannedTime: string;
};

export type ReminderOpeningStore = {
  save(token: string, occurrence: ReminderOpeningOccurrence): Promise<void>;
  deleteOccurrence(occurrence: ReminderOpeningOccurrence): Promise<void>;
  deleteSlot(slot: { scheduleId: string; time: string }): Promise<void>;
};

export function createSqliteReminderOpeningStore(executor: SqliteExecutor): ReminderOpeningStore {
  return {
    async save(token, occurrence) {
      await executor.execute(
        'DELETE FROM reminder_openings WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;',
        [occurrence.scheduleId, occurrence.plannedDate, occurrence.plannedTime],
      );
      await executor.execute(
        'INSERT INTO reminder_openings (token, schedule_id, planned_date, planned_time) VALUES (?, ?, ?, ?);',
        [token, occurrence.scheduleId, occurrence.plannedDate, occurrence.plannedTime],
      );
    },
    async deleteOccurrence(occurrence) {
      await executor.execute(
        'DELETE FROM reminder_openings WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;',
        [occurrence.scheduleId, occurrence.plannedDate, occurrence.plannedTime],
      );
    },
    async deleteSlot(slot) {
      await executor.execute(
        'DELETE FROM reminder_openings WHERE schedule_id = ? AND planned_time = ?;',
        [slot.scheduleId, slot.time],
      );
    },
  };
}
