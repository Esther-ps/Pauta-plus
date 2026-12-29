import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import type { ScheduleReminder } from '../../domain/notifications/notification-scheduler.js';
import { isScheduleKind, parseCyclePattern } from '../../domain/schedules/schedule-kind.js';
import type { ScheduleFrequency, ScheduleWeekday } from '../../domain/schedules/schedule.js';

export type ReminderOpeningOccurrence = {
  scheduleId: string;
  plannedDate: string;
  plannedTime: string;
};

export type ReminderOpeningKind = 'schedule' | 'repeat' | 'postponed';

export type ReminderOpeningRecord = {
  token: string;
  kind: ReminderOpeningKind;
  notificationId: number;
  firesAt: string;
  occurrence: ReminderOpeningOccurrence;
  slotTime: string;
  reminder: ScheduleReminder;
  postponedUntil: string | null;
};

export type ReminderOpeningStore = {
  save(record: ReminderOpeningRecord): Promise<void>;
  list(): Promise<readonly ReminderOpeningRecord[]>;
  deleteOccurrence(occurrence: ReminderOpeningOccurrence): Promise<void>;
  deleteSlot(slot: { scheduleId: string; time: string }): Promise<void>;
  deleteByNotificationId(notificationId: number): Promise<void>;
  deleteAll(): Promise<void>;
};

type OpeningRow = {
  token: string;
  kind: string;
  notification_id: number | null;
  fires_at: string | null;
  schedule_id: string;
  planned_date: string;
  planned_time: string;
  slot_time: string | null;
  schedule_kind: string | null;
  cycle_json: string | null;
  frequency: string | null;
  weekdays_json: string | null;
  start_date: string | null;
  end_date: string | null;
  postponed_until: string | null;
};

function isFrequency(value: string | null): value is ScheduleFrequency {
  return value === 'daily' || value === 'weekly' || value === 'once';
}

function readWeekdays(value: string | null): readonly ScheduleWeekday[] | null {
  if (value === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length > 7) return null;
  const days: ScheduleWeekday[] = [];
  for (const day of parsed) {
    if (day !== 1 && day !== 2 && day !== 3 && day !== 4 && day !== 5 && day !== 6 && day !== 7) return null;
    if (days.includes(day)) return null;
    days.push(day);
  }
  return days;
}

function readRecord(row: OpeningRow): ReminderOpeningRecord | null {
  if (row.kind !== 'schedule' && row.kind !== 'repeat' && row.kind !== 'postponed') return null;
  if (row.notification_id === null || row.fires_at === null || row.slot_time === null) return null;
  if (row.schedule_kind === null || !isScheduleKind(row.schedule_kind)) return null;
  if (!isFrequency(row.frequency) || row.start_date === null) return null;
  const weekdays = readWeekdays(row.weekdays_json);
  if (weekdays === null) return null;
  let cyclePattern = null;
  if (row.cycle_json !== null) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(row.cycle_json);
    } catch {
      return null;
    }
    cyclePattern = parseCyclePattern(parsed);
    if (cyclePattern === null) return null;
  }
  if (row.kind === 'postponed' && row.postponed_until === null) return null;
  return {
    token: row.token,
    kind: row.kind,
    notificationId: row.notification_id,
    firesAt: row.fires_at,
    occurrence: {
      scheduleId: row.schedule_id,
      plannedDate: row.planned_date,
      plannedTime: row.planned_time,
    },
    slotTime: row.slot_time,
    postponedUntil: row.postponed_until,
    reminder: {
      scheduleId: row.schedule_id,
      time: row.slot_time,
      scheduleKind: row.schedule_kind,
      cyclePattern,
      frequency: row.frequency,
      weekdays,
      startDate: row.start_date,
      endDate: row.end_date,
    },
  };
}

export function createSqliteReminderOpeningStore(executor: SqliteExecutor): ReminderOpeningStore {
  return {
    async save(record) {
      await executor.execute(
        'DELETE FROM reminder_openings WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;',
        [record.occurrence.scheduleId, record.occurrence.plannedDate, record.occurrence.plannedTime],
      );
      await executor.execute(
        `INSERT INTO reminder_openings (
          token, schedule_id, planned_date, planned_time, kind, notification_id, fires_at, slot_time,
          schedule_kind, cycle_json, frequency, weekdays_json, start_date, end_date, postponed_until
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          record.token,
          record.occurrence.scheduleId,
          record.occurrence.plannedDate,
          record.occurrence.plannedTime,
          record.kind,
          record.notificationId,
          record.firesAt,
          record.slotTime,
          record.reminder.scheduleKind,
          record.reminder.cyclePattern === null ? null : JSON.stringify(record.reminder.cyclePattern),
          record.reminder.frequency,
          JSON.stringify(record.reminder.weekdays),
          record.reminder.startDate,
          record.reminder.endDate,
          record.postponedUntil,
        ],
      );
    },
    async list() {
      const rows = await executor.query<OpeningRow>(
        `SELECT token, kind, notification_id, fires_at, schedule_id, planned_date, planned_time, slot_time,
                schedule_kind, cycle_json, frequency, weekdays_json, start_date, end_date, postponed_until
         FROM reminder_openings;`,
      );
      return rows.flatMap((row) => {
        const record = readRecord(row);
        return record === null ? [] : [record];
      });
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
    async deleteByNotificationId(notificationId) {
      await executor.execute('DELETE FROM reminder_openings WHERE notification_id = ?;', [notificationId]);
    },
    async deleteAll() {
      await executor.execute('DELETE FROM reminder_openings;');
    },
  };
}
