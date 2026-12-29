import type { Intake, IntakeStatus } from '../../domain/intakes/intake.js';
import { intakeOccurrenceSeq } from '../../domain/intakes/intake.js';
import type { IntakeHistoryFilter, IntakeRepository } from '../../domain/intakes/intake-repository.js';
import { isScheduleKind, type ScheduleKind } from '../../domain/schedules/schedule-kind.js';
import { occurrenceForRepeatingNotice } from '../../domain/notifications/plan-ios-reminders.js';
import type { ScheduleWeekday } from '../../domain/schedules/schedule.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import { withSqliteTransaction } from './schedule-version-storage.js';

type IntakeRow = {
  schedule_id: string;
  planned_date: string;
  planned_time: string;
  occurrence_seq: number;
  planned_at: string;
  actual_at: string | null;
  status: string;
  product_id: string;
  product_name: string;
  dose_amount: string;
  dose_unit: string;
  intake_origin: string;
  schedule_kind_at_record: string;
};

function mapRow(row: IntakeRow): Intake {
  if (!['pending', 'taken', 'skipped', 'unrecorded'].includes(row.status)) throw new Error('invalid intake status');
  if (row.intake_origin !== 'scheduled' && row.intake_origin !== 'as_needed') throw new Error('invalid intake origin');
  if (!isScheduleKind(row.schedule_kind_at_record)) throw new Error('invalid intake schedule kind');
  return {
    scheduleId: row.schedule_id,
    plannedDate: row.planned_date,
    plannedTime: row.planned_time,
    occurrenceSeq: row.occurrence_seq,
    plannedAt: row.planned_at,
    actualAt: row.actual_at,
    status: row.status as IntakeStatus,
    productId: row.product_id,
    productName: row.product_name,
    doseAmount: row.dose_amount,
    doseUnit: row.dose_unit,
    intakeOrigin: row.intake_origin,
    scheduleKindAtRecord: row.schedule_kind_at_record as ScheduleKind,
  };
}

const columns =
  'schedule_id, planned_date, planned_time, occurrence_seq, planned_at, actual_at, status, product_id, product_name, dose_amount, dose_unit, intake_origin, schedule_kind_at_record';

export function createSqliteIntakeRepository(executor: SqliteExecutor): IntakeRepository {
  return {
    async findReminderKey(token) {
      const [row] = await executor.query<{
        schedule_id: string;
        planned_date: string;
        planned_time: string;
        kind: string | null;
        frequency: string | null;
        weekdays_json: string | null;
        slot_time: string | null;
      }>(
        `SELECT schedule_id, planned_date, planned_time, kind, frequency, weekdays_json, slot_time
         FROM reminder_openings WHERE token = ?;`,
        [token],
      );
      if (!row) return null;
      if (row.kind === 'repeat' && (row.frequency === 'daily' || row.frequency === 'weekly') && row.slot_time !== null) {
        let weekdays: ScheduleWeekday[] = [];
        if (row.frequency === 'weekly' && row.weekdays_json !== null) {
          try {
            const parsed: unknown = JSON.parse(row.weekdays_json);
            if (Array.isArray(parsed)) {
              weekdays = parsed.filter((day): day is ScheduleWeekday =>
                day === 1 || day === 2 || day === 3 || day === 4 || day === 5 || day === 6 || day === 7);
            }
          } catch {
            weekdays = [];
          }
        }
        const occurrence = occurrenceForRepeatingNotice(new Date(), row.slot_time, row.frequency, weekdays);
        return { scheduleId: row.schedule_id, ...occurrence };
      }
      return { scheduleId: row.schedule_id, plannedDate: row.planned_date, plannedTime: row.planned_time };
    },
    async findByKey(key) {
      const seq = intakeOccurrenceSeq(key);
      const [row] = await executor.query<IntakeRow>(
        `SELECT ${columns} FROM intakes WHERE schedule_id = ? AND planned_date = ? AND planned_time = ? AND occurrence_seq = ?;`,
        [key.scheduleId, key.plannedDate, key.plannedTime, seq],
      );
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
      await executor.execute(
        `INSERT INTO intakes (${columns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(schedule_id, planned_date, planned_time, occurrence_seq) DO UPDATE SET
          planned_at=excluded.planned_at, actual_at=excluded.actual_at, status=excluded.status,
          product_id=excluded.product_id, product_name=excluded.product_name,
          dose_amount=excluded.dose_amount, dose_unit=excluded.dose_unit,
          intake_origin=excluded.intake_origin, schedule_kind_at_record=excluded.schedule_kind_at_record;`,
        [
          intake.scheduleId,
          intake.plannedDate,
          intake.plannedTime,
          intake.occurrenceSeq,
          intake.plannedAt,
          intake.actualAt,
          intake.status,
          intake.productId,
          intake.productName,
          intake.doseAmount,
          intake.doseUnit,
          intake.intakeOrigin,
          intake.scheduleKindAtRecord,
        ],
      );
      await executor.persist?.();
    },
    async saveMany(intakes) {
      if (intakes.length === 0) return;
      await withSqliteTransaction(executor, async () => {
        for (const intake of intakes) {
          await executor.execute(
            `INSERT INTO intakes (${columns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(schedule_id, planned_date, planned_time, occurrence_seq) DO NOTHING;`,
            [
              intake.scheduleId,
              intake.plannedDate,
              intake.plannedTime,
              intake.occurrenceSeq,
              intake.plannedAt,
              intake.actualAt,
              intake.status,
              intake.productId,
              intake.productName,
              intake.doseAmount,
              intake.doseUnit,
              intake.intakeOrigin,
              intake.scheduleKindAtRecord,
            ],
          );
        }
      });
    },
    async deleteByKey(key) {
      const params = [key.scheduleId, key.plannedDate, key.plannedTime, intakeOccurrenceSeq(key)];
      await withSqliteTransaction(executor, async () => {
        await executor.execute('DELETE FROM reminder_openings WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;', params.slice(0, 3));
        await executor.execute('DELETE FROM reminder_postponements WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;', params.slice(0, 3));
        await executor.execute('DELETE FROM intakes WHERE schedule_id = ? AND planned_date = ? AND planned_time = ? AND occurrence_seq = ?;', params);
      });
    },
  };
}