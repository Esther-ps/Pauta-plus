import type { Schedule } from '../../domain/schedules/schedule.js';
import { civilDateAt, plannedIntakeInstant } from '../../domain/intakes/intake.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

export async function closeScheduleVersion(executor: SqliteExecutor, scheduleId: string, cutoff: Date): Promise<void> {
  const date = civilDateAt(cutoff);
  const instant = cutoff.toISOString();
  await executor.execute(`UPDATE intake_schedule_versions SET valid_through = ?, valid_through_instant = ?
    WHERE schedule_id = ? AND valid_through IS NULL;`, [date, instant, scheduleId]);

  const openings = await executor.query<{ token: string; planned_date: string; planned_time: string }>(
    'SELECT token, planned_date, planned_time FROM reminder_openings WHERE schedule_id = ?;', [scheduleId],
  );
  for (const opening of openings) {
    const planned = plannedIntakeInstant(opening.planned_date, opening.planned_time);
    if (planned === null || planned > cutoff) {
      await executor.execute('DELETE FROM reminder_openings WHERE token = ?;', [opening.token]);
    }
  }

  const postponements = await executor.query<{ planned_date: string; planned_time: string }>(
    'SELECT planned_date, planned_time FROM reminder_postponements WHERE schedule_id = ?;', [scheduleId],
  );
  for (const postponement of postponements) {
    const planned = plannedIntakeInstant(postponement.planned_date, postponement.planned_time);
    if (planned === null || planned > cutoff) {
      await executor.execute(
        'DELETE FROM reminder_postponements WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;',
        [scheduleId, postponement.planned_date, postponement.planned_time],
      );
    }
  }
  await executor.execute(`DELETE FROM intakes
    WHERE schedule_id = ? AND status = 'pending' AND planned_at > ?;`, [scheduleId, instant]);
}

export async function openScheduleVersion(executor: SqliteExecutor, schedule: Schedule, cutoff: Date): Promise<void> {
  const [product] = await executor.query<{ name: string; active: number }>(
    'SELECT name, active FROM products WHERE id = ?;', [schedule.productId],
  );
  if (!product || product.active !== 1) return;
  await executor.execute(`INSERT INTO intake_schedule_versions
    (schedule_id, known_from, known_from_instant, product_id, product_name, dose_amount, dose_unit, schedule_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
  [schedule.id, civilDateAt(cutoff), cutoff.toISOString(), schedule.productId, product.name,
    schedule.doseAmount, schedule.doseUnit, JSON.stringify(schedule)]);
}

export async function withSqliteTransaction<T>(executor: SqliteExecutor, work: () => Promise<T>): Promise<T> {
  const transaction = executor.transaction ?? {
    begin: () => executor.execute('BEGIN IMMEDIATE;'),
    commit: () => executor.execute('COMMIT;'),
    rollback: () => executor.execute('ROLLBACK;'),
  };
  await transaction.begin();
  let committed = false;
  try {
    const result = await work();
    await transaction.commit();
    committed = true;
    await executor.persist?.();
    return result;
  } catch (error) {
    if (!committed) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        throw new AggregateError([error, rollbackError], 'SQLite transaction and rollback failed');
      }
    }
    throw error;
  }
}
