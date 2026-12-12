import type { IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { ReminderPostponement } from '../../domain/notifications/reminder-postponement.js';
import type { ReminderPostponementRepository } from '../../domain/notifications/reminder-postponement-repository.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

type PostponementRow = {
  schedule_id: string;
  planned_date: string;
  planned_time: string;
  postponed_until: string;
};

function mapRow(row: PostponementRow): ReminderPostponement {
  return {
    scheduleId: row.schedule_id,
    plannedDate: row.planned_date,
    plannedTime: row.planned_time,
    postponedUntil: row.postponed_until,
  };
}

export function createSqliteReminderPostponementRepository(executor: SqliteExecutor): ReminderPostponementRepository {
  return {
    async findAll() {
      return (await executor.query<PostponementRow>(
        'SELECT schedule_id, planned_date, planned_time, postponed_until FROM reminder_postponements;',
      )).map(mapRow);
    },
    async findAllActive(now) {
      const instant = now.toISOString();
      return (await executor.query<PostponementRow>(
        'SELECT schedule_id, planned_date, planned_time, postponed_until FROM reminder_postponements WHERE postponed_until > ?;',
        [instant],
      )).map(mapRow);
    },
    async findByOccurrence(key) {
      const [row] = await executor.query<PostponementRow>(
        'SELECT schedule_id, planned_date, planned_time, postponed_until FROM reminder_postponements WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;',
        [key.scheduleId, key.plannedDate, key.plannedTime],
      );
      return row ? mapRow(row) : null;
    },
    async save(postponement) {
      await executor.execute(
        `INSERT INTO reminder_postponements (schedule_id, planned_date, planned_time, postponed_until)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(schedule_id, planned_date, planned_time) DO UPDATE SET postponed_until = excluded.postponed_until;`,
        [postponement.scheduleId, postponement.plannedDate, postponement.plannedTime, postponement.postponedUntil],
      );
      await executor.persist?.();
    },
    async deleteByOccurrence(key) {
      await executor.execute(
        'DELETE FROM reminder_postponements WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;',
        [key.scheduleId, key.plannedDate, key.plannedTime],
      );
      await executor.persist?.();
    },
    async deleteAll() {
      await executor.execute('DELETE FROM reminder_postponements;');
      await executor.persist?.();
    },
  };
}