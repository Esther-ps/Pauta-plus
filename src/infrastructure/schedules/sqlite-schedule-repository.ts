import type { ScheduleRepository, ScheduleSaveOptions } from '../../domain/schedules/schedule-repository.js';
import type { Schedule, ScheduleWeekday } from '../../domain/schedules/schedule.js';
import {
  inferScheduleKindFromLegacy,
  isScheduleKind,
  parseCyclePattern,
} from '../../domain/schedules/schedule-kind.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import { closeScheduleVersion, openScheduleVersion, withSqliteTransaction } from '../intakes/schedule-version-storage.js';

export type ScheduleRow = {
  id: string;
  product_id: string;
  dose_amount: string;
  dose_unit: string;
  schedule_kind: string | null;
  cycle_json: string | null;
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

export function mapScheduleRowForIntakes(row: ScheduleRow): Schedule {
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

  const scheduleKind =
    row.schedule_kind !== null && isScheduleKind(row.schedule_kind)
      ? row.schedule_kind
      : inferScheduleKindFromLegacy(frequency, row.end_date);

  let cyclePattern = null;
  if (row.cycle_json !== null && row.cycle_json !== '') {
    cyclePattern = parseCyclePattern(JSON.parse(row.cycle_json));
    if (scheduleKind === 'cyclic' && cyclePattern === null) {
      throw new Error('invalid schedule cycle');
    }
  }

  return {
    id: row.id,
    productId: row.product_id,
    doseAmount: row.dose_amount,
    doseUnit: row.dose_unit,
    scheduleKind,
    cyclePattern,
    times,
    frequency,
    weekdays,
    startDate: row.start_date,
    endDate: row.end_date,
    status,
  };
}

export function createSqliteScheduleRepository(executor: SqliteExecutor, clock = () => new Date()): ScheduleRepository {
  return {
    async findAll() {
      const rows = await executor.query<ScheduleRow>('SELECT * FROM schedules;');
      return rows.map(mapScheduleRowForIntakes);
    },
    async findById(id) {
      const [row] = await executor.query<ScheduleRow>(
        'SELECT * FROM schedules WHERE id = ?;',
        [id],
      );
      return row ? mapScheduleRowForIntakes(row) : null;
    },
    async save(schedule, options?: ScheduleSaveOptions) {
      await withSqliteTransaction(executor, async () => {
        const cutoff = clock();
        const [previous] = await executor.query<{ id: string }>('SELECT id FROM schedules WHERE id = ?;', [schedule.id]);
        if (previous) await closeScheduleVersion(executor, schedule.id, cutoff);
        await executor.execute(
          `INSERT INTO schedules (
            id, product_id, dose_amount, dose_unit, schedule_kind, cycle_json, times_json, frequency, weekdays_json,
            start_date, end_date, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            product_id = excluded.product_id,
            dose_amount = excluded.dose_amount,
            dose_unit = excluded.dose_unit,
            schedule_kind = excluded.schedule_kind,
            cycle_json = excluded.cycle_json,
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
            schedule.scheduleKind,
            schedule.cyclePattern === null ? null : JSON.stringify(schedule.cyclePattern),
            JSON.stringify(schedule.times),
            schedule.frequency,
            JSON.stringify(schedule.weekdays),
            schedule.startDate,
            schedule.endDate,
            schedule.status,
          ],
        );
        if (schedule.status === 'active') {
          await openScheduleVersion(executor, schedule, cutoff, options);
        }
      });
    },
    async deleteById(id) {
      await withSqliteTransaction(executor, async () => {
        await closeScheduleVersion(executor, id, clock());
        await executor.execute('DELETE FROM schedules WHERE id = ?;', [id]);
      });
    },
  };
}