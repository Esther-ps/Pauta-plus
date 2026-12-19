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
  const pending = await executor.query<{ planned_date: string; planned_time: string; occurrence_seq: number }>(
    `SELECT planned_date, planned_time, occurrence_seq FROM intakes
     WHERE schedule_id = ? AND status = 'pending';`,
    [scheduleId],
  );
  for (const row of pending) {
    const planned = plannedIntakeInstant(row.planned_date, row.planned_time);
    if (planned === null || planned.getTime() > cutoff.getTime()) {
      await executor.execute(
        `DELETE FROM intakes
         WHERE schedule_id = ? AND planned_date = ? AND planned_time = ? AND occurrence_seq = ?;`,
        [scheduleId, row.planned_date, row.planned_time, row.occurrence_seq],
      );
    }
  }
}

export type OpenScheduleVersionOptions = Readonly<{
  boundThroughInstantOnEndDate?: boolean;
}>;

export async function openScheduleVersion(
  executor: SqliteExecutor,
  schedule: Schedule,
  cutoff: Date,
  options?: OpenScheduleVersionOptions,
): Promise<void> {
  const [product] = await executor.query<{ name: string; active: number }>(
    'SELECT name, active FROM products WHERE id = ?;', [schedule.productId],
  );
  if (!product || product.active !== 1) return;
  const knownFrom = civilDateAt(cutoff);
  let validThrough: string | null = null;
  let validThroughInstant: string | null = null;
  if (
    options?.boundThroughInstantOnEndDate === true &&
    schedule.endDate !== null &&
    schedule.endDate === knownFrom
  ) {
    validThrough = schedule.endDate;
    validThroughInstant = cutoff.toISOString();
  }
  await executor.execute(`INSERT INTO intake_schedule_versions
    (schedule_id, known_from, valid_through, known_from_instant, valid_through_instant,
     product_id, product_name, dose_amount, dose_unit, schedule_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
  [schedule.id, knownFrom, validThrough, cutoff.toISOString(), validThroughInstant,
    schedule.productId, product.name, schedule.doseAmount, schedule.doseUnit, JSON.stringify(schedule)]);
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
