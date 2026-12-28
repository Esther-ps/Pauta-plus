import { civilDateAt } from '../../domain/intakes/intake.js';
import { inferScheduleKindFromLegacy } from '../../domain/schedules/schedule-kind.js';
import type { ScheduleFrequency } from '../../domain/schedules/schedule.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

async function migrateScheduleKindColumns(executor: SqliteExecutor): Promise<void> {
  let scheduleColumns = await executor.query<{ name: string }>('PRAGMA table_info(schedules);');
  if (!scheduleColumns.some(({ name }) => name === 'schedule_kind')) {
    await executor.execute('ALTER TABLE schedules ADD COLUMN schedule_kind TEXT;');
    scheduleColumns = await executor.query<{ name: string }>('PRAGMA table_info(schedules);');
  }
  if (!scheduleColumns.some(({ name }) => name === 'cycle_json')) {
    await executor.execute('ALTER TABLE schedules ADD COLUMN cycle_json TEXT;');
  }
  await executor.execute(`
    UPDATE schedules SET schedule_kind = CASE
      WHEN frequency = 'once' THEN 'single_dose'
      WHEN end_date IS NOT NULL THEN 'temporary'
      ELSE 'continuous'
    END
    WHERE schedule_kind IS NULL OR schedule_kind = '';
  `);
}

async function migrateIntakesOccurrenceColumns(executor: SqliteExecutor): Promise<void> {
  const intakeColumns = await executor.query<{ name: string }>('PRAGMA table_info(intakes);');
  if (intakeColumns.length === 0) return;
  if (intakeColumns.some(({ name }) => name === 'occurrence_seq')) return;

  await executor.execute(`
    CREATE TABLE intakes_migrated (
      schedule_id TEXT NOT NULL,
      planned_date TEXT NOT NULL,
      planned_time TEXT NOT NULL,
      occurrence_seq INTEGER NOT NULL DEFAULT 0,
      planned_at TEXT NOT NULL,
      actual_at TEXT,
      status TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      dose_amount TEXT NOT NULL,
      dose_unit TEXT NOT NULL,
      intake_origin TEXT NOT NULL DEFAULT 'scheduled',
      schedule_kind_at_record TEXT NOT NULL DEFAULT 'continuous',
      PRIMARY KEY (schedule_id, planned_date, planned_time, occurrence_seq)
    );
  `);
  await executor.execute(`
    INSERT INTO intakes_migrated (
      schedule_id, planned_date, planned_time, occurrence_seq, planned_at, actual_at, status,
      product_id, product_name, dose_amount, dose_unit, intake_origin, schedule_kind_at_record
    )
    SELECT
      i.schedule_id, i.planned_date, i.planned_time, 0, i.planned_at, i.actual_at, i.status,
      i.product_id, i.product_name, i.dose_amount, i.dose_unit, 'scheduled',
      COALESCE(
        (
          SELECT CASE
            WHEN json_extract(v.schedule_json, '$.scheduleKind') IN (
              'continuous', 'temporary', 'single_dose', 'as_needed', 'cyclic'
            ) THEN json_extract(v.schedule_json, '$.scheduleKind')
            WHEN json_extract(v.schedule_json, '$.frequency') = 'once' THEN 'single_dose'
            WHEN json_extract(v.schedule_json, '$.endDate') IS NOT NULL
              AND json_extract(v.schedule_json, '$.endDate') != 'null' THEN 'temporary'
            ELSE 'continuous'
          END
          FROM intake_schedule_versions v
          WHERE v.schedule_id = i.schedule_id
            AND (
              (v.known_from_instant IS NOT NULL AND i.planned_at >= v.known_from_instant)
              OR (v.known_from_instant IS NULL AND i.planned_date >= v.known_from)
            )
            AND (
              (v.valid_through_instant IS NOT NULL AND i.planned_at <= v.valid_through_instant)
              OR (
                v.valid_through_instant IS NULL
                AND (v.valid_through IS NULL OR i.planned_date <= v.valid_through)
              )
            )
          ORDER BY v.id DESC
          LIMIT 1
        ),
        s.schedule_kind,
        CASE
          WHEN s.frequency = 'once' THEN 'single_dose'
          WHEN s.end_date IS NOT NULL THEN 'temporary'
          ELSE 'continuous'
        END,
        'continuous'
      )
    FROM intakes i
    LEFT JOIN schedules s ON s.id = i.schedule_id;
  `);
  await executor.execute('DROP TABLE intakes;');
  await executor.execute('ALTER TABLE intakes_migrated RENAME TO intakes;');
  await executor.execute(`CREATE INDEX IF NOT EXISTS intakes_date ON intakes (planned_date, planned_time);`);
  await executor.execute(`CREATE INDEX IF NOT EXISTS intakes_history ON intakes (planned_date, product_id);`);
}

async function migrateReminderOpeningColumns(executor: SqliteExecutor): Promise<void> {
  const columns = await executor.query<{ name: string }>('PRAGMA table_info(reminder_openings);');
  const names = new Set(columns.map((column) => column.name));
  const additions: readonly (readonly [string, string])[] = [
    ['kind', "TEXT NOT NULL DEFAULT 'schedule'"],
    ['notification_id', 'INTEGER'],
    ['fires_at', 'TEXT'],
    ['slot_time', 'TEXT'],
    ['schedule_kind', 'TEXT'],
    ['cycle_json', 'TEXT'],
    ['frequency', 'TEXT'],
    ['weekdays_json', 'TEXT'],
    ['start_date', 'TEXT'],
    ['end_date', 'TEXT'],
    ['postponed_until', 'TEXT'],
  ];
  for (const [name, definition] of additions) {
    if (!names.has(name)) {
      await executor.execute(`ALTER TABLE reminder_openings ADD COLUMN ${name} ${definition};`);
    }
  }
}

export async function migrateUserSchema(executor: SqliteExecutor, clock = () => new Date()): Promise<void> {
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      product_type TEXT NOT NULL,
      presentation TEXT NOT NULL,
      concentration TEXT,
      notes TEXT,
      active INTEGER NOT NULL
    );
  `);
  const productColumns = await executor.query<{ name: string }>('PRAGMA table_info(products);');
  if (!productColumns.some(({ name }) => name === 'cima_nregistro')) {
    await executor.execute('ALTER TABLE products ADD COLUMN cima_nregistro TEXT;');
  }
  await executor.execute(`
    CREATE UNIQUE INDEX IF NOT EXISTS products_cima_nregistro_unique
    ON products (cima_nregistro)
    WHERE cima_nregistro IS NOT NULL;
  `);
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS consent_state (
      single_key INTEGER PRIMARY KEY CHECK (single_key = 1),
      granted_at TEXT NOT NULL,
      purpose_version TEXT NOT NULL,
      withdrawn_at TEXT
    );
  `);
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS optional_consent (
      purpose_key TEXT PRIMARY KEY NOT NULL,
      granted_at TEXT NOT NULL,
      withdrawn_at TEXT
    );
  `);
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS schedules (
      id TEXT PRIMARY KEY NOT NULL,
      product_id TEXT NOT NULL,
      dose_amount TEXT NOT NULL,
      dose_unit TEXT NOT NULL,
      times_json TEXT NOT NULL,
      frequency TEXT NOT NULL,
      weekdays_json TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      status TEXT NOT NULL
    );
  `);
  await executor.execute(`
    CREATE INDEX IF NOT EXISTS schedules_product_id ON schedules (product_id);
  `);
  await migrateScheduleKindColumns(executor);
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS intake_schedule_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      schedule_id TEXT NOT NULL,
      known_from TEXT NOT NULL,
      valid_through TEXT,
      known_from_instant TEXT,
      valid_through_instant TEXT,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      dose_amount TEXT NOT NULL,
      dose_unit TEXT NOT NULL,
      schedule_json TEXT NOT NULL
    );
  `);
  const versionColumns = await executor.query<{ name: string }>('PRAGMA table_info(intake_schedule_versions);');
  if (!versionColumns.some(({ name }) => name === 'known_from_instant')) {
    await executor.execute('ALTER TABLE intake_schedule_versions ADD COLUMN known_from_instant TEXT;');
  }
  if (!versionColumns.some(({ name }) => name === 'valid_through_instant')) {
    await executor.execute('ALTER TABLE intake_schedule_versions ADD COLUMN valid_through_instant TEXT;');
  }
  await executor.execute(`CREATE INDEX IF NOT EXISTS intake_versions_schedule ON intake_schedule_versions (schedule_id, known_from);`);
  const legacySchedules = await executor.query<{ id: string; product_id: string; dose_amount: string; dose_unit: string;
    times_json: string; frequency: string; weekdays_json: string; start_date: string; end_date: string | null; status: string;
    schedule_kind: string | null; cycle_json: string | null;
    product_name: string; }>(`SELECT s.*, p.name AS product_name FROM schedules s JOIN products p ON p.id=s.product_id
      WHERE s.status='active' AND p.active=1 AND NOT EXISTS
        (SELECT 1 FROM intake_schedule_versions v WHERE v.schedule_id=s.id);`);
  const knownFrom = clock();
  const today = civilDateAt(knownFrom);
  for (const row of legacySchedules) await executor.execute(`INSERT INTO intake_schedule_versions
    (schedule_id, known_from, known_from_instant, product_id, product_name, dose_amount, dose_unit, schedule_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?);`, [row.id, today, knownFrom.toISOString(), row.product_id, row.product_name, row.dose_amount, row.dose_unit,
      JSON.stringify({
        id: row.id,
        productId: row.product_id,
        doseAmount: row.dose_amount,
        doseUnit: row.dose_unit,
        scheduleKind:
          row.schedule_kind ??
          inferScheduleKindFromLegacy(row.frequency as ScheduleFrequency, row.end_date),
        cyclePattern: row.cycle_json ? JSON.parse(row.cycle_json) : null,
        times: JSON.parse(row.times_json),
        frequency: row.frequency,
        weekdays: JSON.parse(row.weekdays_json),
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
      })]);
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS intakes (
      schedule_id TEXT NOT NULL,
      planned_date TEXT NOT NULL,
      planned_time TEXT NOT NULL,
      occurrence_seq INTEGER NOT NULL DEFAULT 0,
      planned_at TEXT NOT NULL,
      actual_at TEXT,
      status TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      dose_amount TEXT NOT NULL,
      dose_unit TEXT NOT NULL,
      intake_origin TEXT NOT NULL DEFAULT 'scheduled',
      schedule_kind_at_record TEXT NOT NULL DEFAULT 'continuous',
      PRIMARY KEY (schedule_id, planned_date, planned_time, occurrence_seq)
    );
  `);
  await migrateIntakesOccurrenceColumns(executor);
  await executor.execute(`CREATE INDEX IF NOT EXISTS intakes_date ON intakes (planned_date, planned_time);`);
  await executor.execute(`CREATE INDEX IF NOT EXISTS intakes_history ON intakes (planned_date, product_id);`);
  await executor.execute(`CREATE TABLE IF NOT EXISTS reminder_openings (
    token TEXT PRIMARY KEY NOT NULL,
    schedule_id TEXT NOT NULL,
    planned_date TEXT NOT NULL,
    planned_time TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'schedule',
    notification_id INTEGER,
    fires_at TEXT,
    slot_time TEXT,
    schedule_kind TEXT,
    cycle_json TEXT,
    frequency TEXT,
    weekdays_json TEXT,
    start_date TEXT,
    end_date TEXT,
    postponed_until TEXT
  );`);
  await migrateReminderOpeningColumns(executor);
  await executor.execute(`CREATE INDEX IF NOT EXISTS reminder_openings_slot ON reminder_openings (schedule_id, planned_date, planned_time);`);
  await executor.execute(`CREATE TABLE IF NOT EXISTS reminder_postponements (
    schedule_id TEXT NOT NULL,
    planned_date TEXT NOT NULL,
    planned_time TEXT NOT NULL,
    postponed_until TEXT NOT NULL,
    PRIMARY KEY (schedule_id, planned_date, planned_time)
  );`);
  await executor.execute(`CREATE INDEX IF NOT EXISTS reminder_postponements_until ON reminder_postponements (postponed_until);`);
  await executor.execute(`
    CREATE TRIGGER IF NOT EXISTS schedules_validate_product_on_insert
    AFTER INSERT ON schedules
    WHEN NOT EXISTS (SELECT 1 FROM products WHERE id = NEW.product_id AND active = 1)
    BEGIN
      SELECT RAISE(ABORT, 'schedule requires an active product');
    END;
  `);
  await executor.execute(`
    CREATE TRIGGER IF NOT EXISTS schedules_validate_product_on_update
    AFTER UPDATE OF product_id ON schedules
    WHEN NEW.product_id <> OLD.product_id
      AND NOT EXISTS (SELECT 1 FROM products WHERE id = NEW.product_id AND active = 1)
    BEGIN
      SELECT RAISE(ABORT, 'schedule requires an active product');
    END;
  `);
  await executor.execute(`
    CREATE TRIGGER IF NOT EXISTS products_delete_schedules
    AFTER DELETE ON products
    BEGIN
      DELETE FROM schedules WHERE product_id = OLD.id;
    END;
  `);
  if (legacySchedules.length > 0) await executor.persist?.();
}
