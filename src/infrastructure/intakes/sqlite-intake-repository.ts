import type { Intake, IntakeStatus } from '../../domain/intakes/intake.js';
import type { IntakeHistoryFilter, IntakeRepository } from '../../domain/intakes/intake-repository.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import { withSqliteTransaction } from './schedule-version-storage.js';

type IntakeRow = {
  schedule_id: string; planned_date: string; planned_time: string; planned_at: string; actual_at: string | null;
  status: string; product_id: string; product_name: string; dose_amount: string; dose_unit: string;
};

function mapRow(row: IntakeRow): Intake {
  if (!['pending', 'taken', 'skipped', 'unrecorded'].includes(row.status)) throw new Error('invalid intake status');
  return { scheduleId: row.schedule_id, plannedDate: row.planned_date, plannedTime: row.planned_time,
    plannedAt: row.planned_at, actualAt: row.actual_at, status: row.status as IntakeStatus,
    productId: row.product_id, productName: row.product_name, doseAmount: row.dose_amount, doseUnit: row.dose_unit };
}

const columns = 'schedule_id, planned_date, planned_time, planned_at, actual_at, status, product_id, product_name, dose_amount, dose_unit';

export function createSqliteIntakeRepository(executor: SqliteExecutor): IntakeRepository {
  return {
    async findReminderKey(token) {
      const [row] = await executor.query<{ schedule_id: string; planned_date: string; planned_time: string }>(
        'SELECT schedule_id, planned_date, planned_time FROM reminder_openings WHERE token = ?;', [token],
      );
      return row ? { scheduleId: row.schedule_id, plannedDate: row.planned_date, plannedTime: row.planned_time } : null;
    },
    async findByKey(key) {
      const [row] = await executor.query<IntakeRow>(`SELECT ${columns} FROM intakes WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;`, [key.scheduleId, key.plannedDate, key.plannedTime]);
      return row ? mapRow(row) : null;
    },
    async findByDate(date) {
      return (await executor.query<IntakeRow>(`SELECT ${columns} FROM intakes WHERE planned_date = ?;`, [date])).map(mapRow);
    },
    async findHistory(filter: IntakeHistoryFilter) {
      const params = [filter.fromDate, filter.throughDate];
      const productClause = filter.productId === undefined ? '' : ' AND product_id = ?';
      if (filter.productId !== undefined) params.push(filter.productId);
      return (await executor.query<IntakeRow>(`SELECT ${columns} FROM intakes WHERE planned_date BETWEEN ? AND ?${productClause};`, params)).map(mapRow);
    },
    async save(intake) {
      await executor.execute(`INSERT INTO intakes (${columns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(schedule_id, planned_date, planned_time) DO UPDATE SET
          planned_at=excluded.planned_at, actual_at=excluded.actual_at, status=excluded.status,
          product_id=excluded.product_id, product_name=excluded.product_name,
          dose_amount=excluded.dose_amount, dose_unit=excluded.dose_unit;`,
      [intake.scheduleId, intake.plannedDate, intake.plannedTime, intake.plannedAt, intake.actualAt, intake.status,
        intake.productId, intake.productName, intake.doseAmount, intake.doseUnit]);
      await executor.persist?.();
    },
    async saveMany(intakes) {
      if (intakes.length === 0) return;
      await withSqliteTransaction(executor, async () => {
        for (const intake of intakes) await executor.execute(
          `INSERT INTO intakes (${columns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(schedule_id, planned_date, planned_time) DO NOTHING;`,
          [intake.scheduleId, intake.plannedDate, intake.plannedTime, intake.plannedAt, intake.actualAt, intake.status,
            intake.productId, intake.productName, intake.doseAmount, intake.doseUnit]);
      });
    },
    async deleteByKey(key) {
      const params = [key.scheduleId, key.plannedDate, key.plannedTime];
      await withSqliteTransaction(executor, async () => {
        await executor.execute('DELETE FROM reminder_openings WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;', params);
        await executor.execute('DELETE FROM reminder_postponements WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;', params);
        await executor.execute('DELETE FROM intakes WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;', params);
      });
    },
  };
}
