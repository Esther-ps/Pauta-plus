import { civilDateAt, type IntakeSnapshot, type ScheduleValidity } from '../../domain/intakes/intake.js';
import type { IntakeScheduleRecord, IntakeScheduleSource } from '../../domain/intakes/intake-repository.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import { parseStoredSchedule } from '../schedules/parse-stored-schedule.js';

type VersionRow = { schedule_id: string; known_from: string; valid_through: string | null;
  known_from_instant: string | null; valid_through_instant: string | null; product_id: string;
  product_name: string; dose_amount: string; dose_unit: string; schedule_json: string };

function fromVersion(row: VersionRow): IntakeScheduleRecord {
  const schedule = parseStoredSchedule(JSON.parse(row.schedule_json));
  const snapshot: IntakeSnapshot = { productId: row.product_id, productName: row.product_name,
    doseAmount: row.dose_amount, doseUnit: row.dose_unit };
  const fromInstant = row.known_from_instant ?? undefined;
  const throughInstant = row.valid_through_instant ?? undefined;
  const from = fromInstant === undefined ? row.known_from : civilDateAt(new Date(fromInstant));
  const through = throughInstant === undefined ? row.valid_through : civilDateAt(new Date(throughInstant));
  const validity: ScheduleValidity[] = [{ from, through, fromInstant, throughInstant }];
  return { schedule, snapshot, knownFrom: from, validity };
}

export function createSqliteIntakeScheduleSource(executor: SqliteExecutor): IntakeScheduleSource {
  return {
    async findAll() {
      const versions = await executor.query<VersionRow>(
        'SELECT * FROM intake_schedule_versions ORDER BY schedule_id, id;',
      );
      return versions.map(fromVersion);
    },
    async findVersionsByScheduleId(id) {
      const versions = await executor.query<VersionRow>(
        'SELECT * FROM intake_schedule_versions WHERE schedule_id = ? ORDER BY id;', [id],
      );
      return versions.map(fromVersion);
    },
  };
}
