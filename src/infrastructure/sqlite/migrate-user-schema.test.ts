import initSqlJs, { type Database } from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';
import type { SqliteBindValue, SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import { migrateUserSchema } from './migrate-user-schema.js';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => { SQL = await initSqlJs(); });

function executor(db: Database): SqliteExecutor {
  return {
    async execute(sql: string, params: SqliteBindValue[] = []) { db.run(sql, params); },
    async query<T extends Record<string, unknown>>(sql: string, params: SqliteBindValue[] = []) {
      const statement = db.prepare(sql, params);
      const rows: T[] = [];
      try { while (statement.step()) rows.push(statement.getAsObject() as T); } finally { statement.free(); }
      return rows;
    },
  };
}

async function legacySchedulesDb(sql: SqliteExecutor): Promise<void> {
  await sql.execute(`
    CREATE TABLE products (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      product_type TEXT NOT NULL,
      presentation TEXT NOT NULL,
      concentration TEXT,
      notes TEXT,
      active INTEGER NOT NULL
    );
  `);
  await sql.execute(`
    CREATE TABLE schedules (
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
  await sql.execute(
    `INSERT INTO products (id, name, product_type, presentation, active) VALUES (?, ?, ?, ?, 1);`,
    ['product-legacy', 'Producto ficticio', 'medication', 'Comprimido'],
  );
  const row = (
    id: string,
    frequency: string,
    endDate: string | null,
  ): SqliteBindValue[] => [
    id,
    'product-legacy',
    '1',
    'unidad',
    '["08:00"]',
    frequency,
    frequency === 'once' ? '[]' : '[]',
    '2026-01-01',
    endDate,
    'active',
  ];
  await sql.execute(
    `INSERT INTO schedules (
      id, product_id, dose_amount, dose_unit, times_json, frequency, weekdays_json, start_date, end_date, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      ...row('schedule-once', 'once', null),
      ...row('schedule-temporary', 'daily', '2026-12-31'),
      ...row('schedule-continuous', 'daily', null),
    ],
  );
}

type ScheduleKindRow = { id: string; schedule_kind: string | null; cycle_json: string | null };

describe('migrateUserSchema schedule_kind backfill (MV-01, MV-02)', () => {
  it('añade columnas y rellena schedule_kind desde frequency y end_date en esquema legacy', async () => {
    const db = new SQL.Database();
    const sql = executor(db);
    const clock = () => new Date('2026-03-01T10:00:00.000Z');
    try {
      await legacySchedulesDb(sql);
      const beforeColumns = await sql.query<{ name: string }>('PRAGMA table_info(schedules);');
      expect(beforeColumns.map(({ name }) => name)).not.toContain('schedule_kind');
      expect(beforeColumns.map(({ name }) => name)).not.toContain('cycle_json');

      await migrateUserSchema(sql, clock);

      const afterColumns = await sql.query<{ name: string }>('PRAGMA table_info(schedules);');
      expect(afterColumns.map(({ name }) => name)).toEqual(
        expect.arrayContaining(['schedule_kind', 'cycle_json']),
      );
      const rows = await sql.query<ScheduleKindRow>(
        'SELECT id, schedule_kind, cycle_json FROM schedules ORDER BY id;',
      );
      expect(rows).toEqual([
        { id: 'schedule-continuous', schedule_kind: 'continuous', cycle_json: null },
        { id: 'schedule-once', schedule_kind: 'single_dose', cycle_json: null },
        { id: 'schedule-temporary', schedule_kind: 'temporary', cycle_json: null },
      ]);
    } finally {
      db.close();
    }
  });

  it('no altera schedule_kind ni duplica versiones al migrar de nuevo', async () => {
    const db = new SQL.Database();
    const sql = executor(db);
    const clock = () => new Date('2026-03-01T10:00:00.000Z');
    try {
      await legacySchedulesDb(sql);
      await migrateUserSchema(sql, clock);
      const afterFirst = await sql.query<ScheduleKindRow>(
        'SELECT id, schedule_kind, cycle_json FROM schedules ORDER BY id;',
      );
      const versionCountFirst = (
        await sql.query<{ count: number }>('SELECT COUNT(*) AS count FROM intake_schedule_versions;')
      )[0]?.count;

      await migrateUserSchema(sql, clock);

      const afterSecond = await sql.query<ScheduleKindRow>(
        'SELECT id, schedule_kind, cycle_json FROM schedules ORDER BY id;',
      );
      const versionCountSecond = (
        await sql.query<{ count: number }>('SELECT COUNT(*) AS count FROM intake_schedule_versions;')
      )[0]?.count;
      expect(afterSecond).toEqual(afterFirst);
      expect(versionCountSecond).toBe(versionCountFirst);
      expect(versionCountFirst).toBe(3);
    } finally {
      db.close();
    }
  });
});

describe('migrateUserSchema intake history', () => {
  it('rellena schedule_kind_at_record desde la versión vigente al migrar intakes', async () => {
    const db = new SQL.Database();
    const sql = executor(db);
    const clock = () => new Date('2026-03-01T10:00:00.000Z');
    try {
      await migrateUserSchema(sql, clock);
      await sql.execute(
        `INSERT INTO products (id, name, product_type, presentation, active)
         VALUES (?, ?, ?, ?, 1);`,
        ['product-1', 'Producto', 'medication', 'Ficticia'],
      );
      await sql.execute(
        `INSERT INTO schedules (
          id, product_id, dose_amount, dose_unit, schedule_kind, cycle_json, times_json,
          frequency, weekdays_json, start_date, end_date, status
        ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?);`,
        [
          'schedule-1',
          'product-1',
          '1',
          'unidad',
          'temporary',
          '["08:00"]',
          'daily',
          '[]',
          '2026-02-01',
          '2026-06-01',
          'active',
        ],
      );
      const temporaryJson = JSON.stringify({
        id: 'schedule-1',
        productId: 'product-1',
        doseAmount: '1',
        doseUnit: 'unidad',
        scheduleKind: 'temporary',
        cyclePattern: null,
        times: ['08:00'],
        frequency: 'daily',
        weekdays: [],
        startDate: '2026-02-01',
        endDate: '2026-06-01',
        status: 'active',
      });
      const continuousJson = JSON.stringify({
        ...JSON.parse(temporaryJson),
        scheduleKind: 'continuous',
        endDate: null,
      });
      await sql.execute(
        `INSERT INTO intake_schedule_versions (
          schedule_id, known_from, known_from_instant, valid_through, valid_through_instant,
          product_id, product_name, dose_amount, dose_unit, schedule_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?);`,
        [
          'schedule-1', '2026-02-01', '2026-02-01T00:00:00.000Z', '2026-03-01', '2026-03-01T12:00:00.000Z',
          'product-1', 'Producto', '1', 'unidad', temporaryJson,
          'schedule-1', '2026-03-01', '2026-03-01T12:00:00.000Z',
          'product-1', 'Producto', '1', 'unidad', continuousJson,
        ],
      );
      await sql.execute('DROP TABLE intakes;');
      await sql.execute(`
        CREATE TABLE intakes (
          schedule_id TEXT NOT NULL,
          planned_date TEXT NOT NULL,
          planned_time TEXT NOT NULL,
          planned_at TEXT NOT NULL,
          actual_at TEXT,
          status TEXT NOT NULL,
          product_id TEXT NOT NULL,
          product_name TEXT NOT NULL,
          dose_amount TEXT NOT NULL,
          dose_unit TEXT NOT NULL,
          PRIMARY KEY (schedule_id, planned_date, planned_time)
        );
      `);
      await sql.execute(
        `INSERT INTO intakes VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?);`,
        [
          'schedule-1',
          '2026-02-15',
          '08:00',
          '2026-02-15T08:00:00.000Z',
          'taken',
          'product-1',
          'Producto',
          '1',
          'unidad',
        ],
      );
      await migrateUserSchema(sql, clock);
      const rows = await sql.query<{ schedule_kind_at_record: string; planned_date: string }>(
        'SELECT planned_date, schedule_kind_at_record FROM intakes ORDER BY planned_date;',
      );
      expect(rows).toEqual([{ planned_date: '2026-02-15', schedule_kind_at_record: 'temporary' }]);
    } finally {
      db.close();
    }
  });
});