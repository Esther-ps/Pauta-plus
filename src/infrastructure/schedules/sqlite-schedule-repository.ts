import type { ScheduleRepository } from '../../domain/schedules/schedule-repository.js';
import type { Schedule, ScheduleWeekday } from '../../domain/schedules/schedule.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

type ScheduleRow = {
  id: string;
  product_id: string;
  dose_amount: string;
  dose_unit: string;
  times_json: string;
  frequency: string;
  weekdays_json: string;
  start_date: string;
  end_date: string | null;
  status: string;
};

function isWeekday(value: unknown): value is ScheduleWeekday {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 7;
}

function mapRow(row: ScheduleRow): Schedule {
  const { frequency, status } = row;
  if (frequency !== 'daily' && frequency !== 'weekly' && frequency !== 'once') {
    throw new Error('invalid schedule frequency');
  }
  if (status !== 'active' && status !== 'paused') {
    throw new Error('invalid schedule status');
  }

  const times: unknown = JSON.parse(row.times_json);
  const weekdays: unknown = JSON.parse(row.weekdays_json);
  if (!Array.isArray(times) || !times.every((time) => typeof time === 'string')) {
    throw new Error('invalid schedule times');
  }
  if (!Array.isArray(weekdays) || !weekdays.every(isWeekday)) {
    throw new Error('invalid schedule weekdays');
  }

  return {
    id: row.id,
    productId: row.product_id,
    doseAmount: row.dose_amount,
    doseUnit: row.dose_unit,
    times,
    frequency,
    weekdays,
    startDate: row.start_date,
    endDate: row.end_date,
    status,
  };
}

export function createSqliteScheduleRepository(executor: SqliteExecutor): ScheduleRepository {
  return {
    async findAll() {
      const rows = await executor.query<ScheduleRow>('SELECT * FROM schedules;');
      return rows.map(mapRow);
    },
    async findById(id) {
      const [row] = await executor.query<ScheduleRow>(
        'SELECT * FROM schedules WHERE id = ?;',
        [id],
      );
      return row ? mapRow(row) : null;
    },
    async save(schedule) {
      await executor.execute(
        `INSERT INTO schedules (
          id, product_id, dose_amount, dose_unit, times_json, frequency, weekdays_json,
          start_date, end_date, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          product_id = excluded.product_id,
          dose_amount = excluded.dose_amount,
          dose_unit = excluded.dose_unit,
          times_json = excluded.times_json,
          frequency = excluded.frequency,
          weekdays_json = excluded.weekdays_json,
          start_date = excluded.start_date,
          end_date = excluded.end_date,
          status = excluded.status;`,
        [
          schedule.id,
          schedule.productId,
          schedule.doseAmount,
          schedule.doseUnit,
          JSON.stringify(schedule.times),
          schedule.frequency,
          JSON.stringify(schedule.weekdays),
          schedule.startDate,
          schedule.endDate,
          schedule.status,
        ],
      );
      await executor.persist?.();
    },
    async deleteById(id) {
      await executor.execute('DELETE FROM schedules WHERE id = ?;', [id]);
      await executor.persist?.();
    },
  };
}
