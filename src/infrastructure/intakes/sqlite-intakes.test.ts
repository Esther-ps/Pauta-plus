import process from 'node:process';
import initSqlJs, { type Database } from 'sql.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SqliteBindValue, SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import type { Intake } from '../../domain/intakes/intake.js';
import type { Product } from '../../domain/products/product.js';
import type { Schedule } from '../../domain/schedules/schedule.js';
import { PRIVACY_PURPOSE_VERSION } from '../../application/consent/privacy-purpose.js';
import { correctIntake, recordIntake } from '../../application/intakes/change-intake.js';
import { findDailyIntakes } from '../../application/intakes/find-daily-intakes.js';
import { findIntakeHistory } from '../../application/intakes/find-intake-history.js';
import { findReminderIntakeByToken } from '../../application/intakes/find-reminder-intake-by-token.js';
import { createSqliteConsentRepository } from '../consent/sqlite-consent-repository.js';
import { createSqliteScheduleRepository } from '../schedules/sqlite-schedule-repository.js';
import { createSqliteProductRepository } from '../products/sqlite-product-repository.js';
import { migrateUserSchema } from '../sqlite/migrate-user-schema.js';
import { createSqliteIntakeRepository } from './sqlite-intake-repository.js';
import { createSqliteIntakeScheduleSource } from './sqlite-intake-schedule-source.js';
import { closeScheduleVersion, openScheduleVersion } from './schedule-version-storage.js';
import { editScheduleFields } from '../../domain/schedules/schedule.js';
import { createSqliteLocalDataWiper } from '../local-data/sqlite-local-data-wiper.js';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
const previousTimezone = process.env.TZ;
beforeAll(async () => {
  process.env.TZ = 'Europe/Madrid';
  SQL = await initSqlJs();
});
afterAll(() => {
  if (previousTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = previousTimezone;
});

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

const sample: Intake = {
  scheduleId: 'schedule-demo',
  plannedDate: '2026-03-02',
  plannedTime: '08:00',
  occurrenceSeq: 0,
  plannedAt: '2026-03-02T08:00:00.000Z',
  actualAt: null,
  status: 'pending',
  productId: 'product-demo',
  productName: 'Producto ficticio',
  doseAmount: '1',
  doseUnit: 'unidad',
  intakeOrigin: 'scheduled',
  scheduleKindAtRecord: 'continuous',
};

const product: Product = {
  id: sample.productId, name: sample.productName, productType: 'medication',
  presentation: 'Comprimido ficticio', concentration: null, notes: null, cimaNregistro: null, active: true,
};
const schedule: Schedule = {
  id: sample.scheduleId,
  productId: product.id,
  doseAmount: '1',
  doseUnit: 'unidad',
  scheduleKind: 'continuous',
  cyclePattern: null,
  times: ['08:00', '12:00', '18:00', '21:00'],
  frequency: 'daily',
  weekdays: [],
  startDate: '2026-03-01',
  endDate: null,
  status: 'active',
};
const token = '29f4fd09-05f0-4bdb-b743-d37da7aa2c73';

async function setupValidity() {
  const db = new SQL.Database();
  const sql = executor(db);
  let now = new Date('2026-03-01T07:00:00');
  const clock = () => now;
  await migrateUserSchema(sql, clock);
  const products = createSqliteProductRepository(sql, clock);
  const schedules = createSqliteScheduleRepository(sql, clock);
  const intakes = createSqliteIntakeRepository(sql);
  const consent = createSqliteConsentRepository(sql);
  await consent.save({ grantedAt: now.toISOString(), purposeVersion: PRIVACY_PURPOSE_VERSION, withdrawnAt: null });
  await products.save(product);
  await schedules.save(schedule);
  const deps = { intakes, consent, schedules: createSqliteIntakeScheduleSource(sql), clock };
  return { db, sql, products, schedules, deps, setNow: (value: string) => { now = new Date(value); } };
}

describe('SQLite intakes persistence', () => {
  it('migra las tablas, persiste snapshots, filtra historial y resuelve tokens', async () => {
    const db = new SQL.Database(); const sql = executor(db);
    await migrateUserSchema(sql);
    await sql.execute(
      "INSERT INTO products (id, name, product_type, presentation, concentration, notes, active, cima_nregistro) VALUES ('product-demo','Producto ficticio','medication','comprimido',NULL,NULL,1,NULL);",
    );
    await sql.execute("INSERT INTO schedules VALUES ('schedule-demo','product-demo','1','unidad','[\"08:00\"]','daily','[]','2026-03-01',NULL,'active','continuous',NULL);");
    await openScheduleVersion(sql, schedule, new Date('2026-03-01T07:00:00'));
    const source = createSqliteIntakeScheduleSource(sql);
    expect(await source.findVersionsByScheduleId(schedule.id)).toMatchObject([
      { knownFrom: '2026-03-01', snapshot: { productName: 'Producto ficticio' } },
    ]);
    const repo = createSqliteIntakeRepository(sql);
    await repo.save(sample);
    await repo.save({ ...sample, status: 'taken', actualAt: '2026-03-02T09:00:00.000Z' });
    expect(await repo.findByKey(sample)).toMatchObject({ status: 'taken', productName: 'Producto ficticio' });
    await repo.saveMany([{ ...sample, status: 'pending', actualAt: null }, { ...sample, plannedTime: '09:00' }]);
    expect(await repo.findByDate('2026-03-02')).toHaveLength(2);
    expect(await repo.findHistory({ fromDate: '2026-03-02', throughDate: '2026-03-02', productId: 'product-demo' })).toHaveLength(2);
    await sql.execute("INSERT INTO reminder_openings (token, schedule_id, planned_date, planned_time) VALUES ('token-demo','schedule-demo','2026-03-02','08:00');");
    expect(await repo.findReminderKey!('token-demo')).toEqual({ scheduleId: 'schedule-demo', plannedDate: '2026-03-02', plannedTime: '08:00' });
    db.close();
  });

  it('cierra versiones vigentes y el wiper elimina las tomas y datos relacionados', async () => {
    const db = new SQL.Database(); const sql = executor(db);
    await migrateUserSchema(sql);
    await sql.execute(
      "INSERT INTO products (id, name, product_type, presentation, concentration, notes, active, cima_nregistro) VALUES ('product-demo','Producto ficticio','medication','comprimido',NULL,NULL,1,NULL);",
    );
    await sql.execute("INSERT INTO schedules VALUES ('schedule-demo','product-demo','1','unidad','[\"08:00\"]','daily','[]','2026-03-01',NULL,'active','continuous',NULL);");
    await openScheduleVersion(sql, schedule, new Date('2026-03-01T07:00:00'));
    const cutoff = new Date('2026-03-10T12:00:00');
    await closeScheduleVersion(sql, schedule.id, cutoff);
    expect(await sql.query('SELECT valid_through, valid_through_instant FROM intake_schedule_versions;')).toEqual([
      { valid_through: '2026-03-10', valid_through_instant: cutoff.toISOString() },
    ]);
    await createSqliteIntakeRepository(sql).save(sample);
    await sql.execute("INSERT INTO reminder_openings (token, schedule_id, planned_date, planned_time) VALUES ('token-demo','schedule-demo','2026-03-02','08:00');");
    await sql.execute("INSERT INTO consent_state VALUES (1,'2026-03-01T00:00:00Z','privacy-v1',NULL);");
    await createSqliteLocalDataWiper(sql).wipeAll();
    expect(await sql.query('SELECT * FROM intakes;')).toHaveLength(0);
    expect(await sql.query('SELECT * FROM reminder_openings;')).toHaveLength(0);
    expect(await sql.query('SELECT * FROM intake_schedule_versions;')).toHaveLength(0);
    expect(await sql.query('SELECT * FROM schedules;')).toHaveLength(0);
    expect(await sql.query('SELECT * FROM consent_state;')).toHaveLength(0);
    db.close();
  });

  it('conserva las tomas vencidas o resueltas y retira una futura y su aviso al pausar', async () => {
    const { db, sql, schedules, deps, setNow } = await setupValidity();
    try {
      const date = '2026-03-01';
      expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [
        { plannedTime: '08:00' }, { plannedTime: '12:00' }, { plannedTime: '18:00' }, { plannedTime: '21:00' },
      ] });
      const resolved = await deps.intakes.findByKey({ scheduleId: schedule.id, plannedDate: date, plannedTime: '21:00' });
      await deps.intakes.save({ ...resolved!, status: 'taken', actualAt: deps.clock().toISOString() });
      await sql.execute('INSERT INTO reminder_openings (token, schedule_id, planned_date, planned_time) VALUES (?, ?, ?, ?);', [token, schedule.id, date, '18:00']);
      setNow('2026-03-01T12:00:00');
      await schedules.save({ ...schedule, status: 'paused' });

      expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [
        { plannedTime: '08:00', status: 'pending' },
        { plannedTime: '12:00', status: 'pending' },
        { plannedTime: '21:00', status: 'taken' },
      ] });
      expect(await findReminderIntakeByToken(deps, token)).toMatchObject({ ok: false, code: 'intake.not_found' });
    } finally { db.close(); }
  });

  it('recupera las versiones del mismo día tras editar, reanudar, borrar y reabrir', async () => {
    const { db, sql, products, schedules, setNow } = await setupValidity();
    let snapshot: Uint8Array;
    try {
      setNow('2026-03-01T09:00:00');
      await schedules.save({ ...schedule, doseAmount: '2' });
      setNow('2026-03-01T10:00:00');
      await products.save({ ...product, name: 'Producto ficticio editado' });
      setNow('2026-03-01T13:00:00');
      await sql.execute('INSERT INTO reminder_openings (token, schedule_id, planned_date, planned_time) VALUES (?, ?, ?, ?);', [token, schedule.id, '2026-03-01', '12:00']);
      await schedules.save({ ...schedule, doseAmount: '2', status: 'paused' });
      setNow('2026-03-01T19:00:00');
      await schedules.save({ ...schedule, doseAmount: '3' });
      setNow('2026-03-02T10:00:00');
      await products.deleteById(product.id);
      snapshot = db.export();
    } finally { db.close(); }

    const reopened = new SQL.Database(snapshot);
    try {
      const sql = executor(reopened);
      const clock = () => new Date('2026-03-04T10:00:00');
      await migrateUserSchema(sql, clock);
      const deps = { intakes: createSqliteIntakeRepository(sql), consent: createSqliteConsentRepository(sql),
        schedules: createSqliteIntakeScheduleSource(sql), clock };
      expect(await findReminderIntakeByToken(deps, token)).toMatchObject({
        ok: true, value: { plannedDate: '2026-03-01', plannedTime: '12:00', doseAmount: '2', productName: 'Producto ficticio editado' },
      });
      expect(await findIntakeHistory(deps, { fromDate: '2026-03-01', throughDate: '2026-03-04', productId: product.id }))
        .toMatchObject({ ok: true, value: [
          { plannedDate: '2026-03-02', plannedTime: '08:00', doseAmount: '3', productName: 'Producto ficticio editado' },
          { plannedDate: '2026-03-01', plannedTime: '21:00', doseAmount: '3', productName: 'Producto ficticio editado' },
          { plannedDate: '2026-03-01', plannedTime: '12:00', doseAmount: '2', productName: 'Producto ficticio editado' },
          { plannedDate: '2026-03-01', plannedTime: '08:00', doseAmount: '1', productName: product.name },
        ] });
    } finally { reopened.close(); }
  });

  it('reemplaza las pendientes del mismo horario al editar y las retira al desactivar', async () => {
    const { db, products, schedules, deps, setNow } = await setupValidity();
    try {
      const date = '2026-03-01';
      await findDailyIntakes(deps, date);
      setNow('2026-03-01T08:30:00');
      await schedules.save({ ...schedule, doseAmount: '4' });
      expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [
        { plannedTime: '08:00', doseAmount: '1' }, { plannedTime: '12:00', doseAmount: '4' },
        { plannedTime: '18:00', doseAmount: '4' }, { plannedTime: '21:00', doseAmount: '4' },
      ] });
      setNow('2026-03-01T12:30:00');
      await products.save({ ...product, active: false });
      expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [
        { plannedTime: '08:00', doseAmount: '1' }, { plannedTime: '12:00', doseAmount: '4' },
      ] });
      await schedules.deleteById(schedule.id);
      expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [
        { plannedTime: '08:00', doseAmount: '1' }, { plannedTime: '12:00', doseAmount: '4' },
      ] });
    } finally { db.close(); }
  });

  it('al quitar la marca tras pausar retira solo esa toma y su referencia local de aviso', async () => {
    const { db, sql, schedules, deps, setNow } = await setupValidity();
    try {
      const date = '2026-03-01';
      const key = { scheduleId: schedule.id, plannedDate: date, plannedTime: '18:00' };
      const other = { ...key, scheduleId: 'schedule-other' };
      const due = { ...key, plannedTime: '08:00' };
      const resolved = { ...key, plannedTime: '21:00' };
      await schedules.save({ ...schedule, id: other.scheduleId, times: [other.plannedTime] });
      setNow('2026-03-01T10:00:00');
      await findDailyIntakes(deps, date);
      expect(await recordIntake(deps, { ...key, status: 'taken' })).toMatchObject({ ok: true });
      expect(await recordIntake(deps, { ...resolved, status: 'skipped' })).toMatchObject({ ok: true });
      await schedules.save({ ...schedule, status: 'paused' });

      // Simulate a reference left by a reminder delivery near the schedule change.
      await sql.execute('INSERT INTO reminder_openings (token, schedule_id, planned_date, planned_time) VALUES (?, ?, ?, ?);', [token, key.scheduleId, date, key.plannedTime]);
      await sql.execute('INSERT INTO reminder_openings (token, schedule_id, planned_date, planned_time) VALUES (?, ?, ?, ?);', ['other-token', other.scheduleId, date, other.plannedTime]);
      await sql.execute(`CREATE TRIGGER reject_intake_delete BEFORE DELETE ON intakes
        BEGIN SELECT RAISE(ABORT, 'delete failed'); END;`);
      expect(await correctIntake(deps, { ...key, status: 'pending' })).toMatchObject({ ok: false, kind: 'TECHNICAL' });
      expect(await deps.intakes.findByKey(key)).toMatchObject({ status: 'taken' });
      expect(await deps.intakes.findReminderKey!(token)).toEqual(key);
      await sql.execute('DROP TRIGGER reject_intake_delete;');
      expect(await correctIntake(deps, { ...key, status: 'pending' })).toEqual({ ok: true, value: null });
      expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [
        { ...due, status: 'pending' }, { ...other, status: 'pending' }, { ...resolved, status: 'skipped' },
      ] });
      expect(await recordIntake(deps, { ...key, status: 'taken' })).toMatchObject({ ok: false, code: 'intake.not_found' });
      expect(await deps.intakes.findReminderKey!(token)).toBeNull();
      expect(await deps.intakes.findReminderKey!('other-token')).toEqual(other);
    } finally { db.close(); }
  });

  it('al quitar la marca tras editar restaura los datos vigentes si el mismo horario continúa', async () => {
    const { db, schedules, deps, setNow } = await setupValidity();
    try {
      const date = '2026-03-01';
      const preserved = { scheduleId: schedule.id, plannedDate: date, plannedTime: '18:00' };
      const removed = { ...preserved, plannedTime: '21:00' };
      await findDailyIntakes(deps, date);
      await recordIntake(deps, { ...preserved, status: 'taken' });
      await recordIntake(deps, { ...removed, status: 'skipped' });
      setNow('2026-03-01T10:00:00');
      await schedules.save({ ...schedule, doseAmount: '4', times: ['08:00', '18:00', '22:00'] });

      expect(await correctIntake(deps, { ...preserved, status: 'pending' })).toMatchObject({
        ok: true, value: { ...preserved, status: 'pending', doseAmount: '4', actualAt: null },
      });
      expect(await correctIntake(deps, { ...removed, status: 'pending' })).toEqual({ ok: true, value: null });
      expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [
        { plannedTime: '08:00', doseAmount: '1' },
        { ...preserved, status: 'pending', doseAmount: '4' },
        { plannedTime: '22:00', status: 'pending', doseAmount: '4' },
      ] });
      expect(await recordIntake(deps, { ...removed, status: 'taken' })).toMatchObject({ ok: false, code: 'intake.not_found' });
      expect(await recordIntake(deps, { ...preserved, status: 'taken' })).toMatchObject({
        ok: true, value: { ...preserved, status: 'taken', doseAmount: '4' },
      });
    } finally { db.close(); }
  });

  it('deshace el cierre, la limpieza de avisos y la retirada de pendientes si falla la mutación', async () => {
    const { db, sql, schedules, deps, setNow } = await setupValidity();
    try {
      const date = '2026-03-01';
      await findDailyIntakes(deps, date);
      await sql.execute('INSERT INTO reminder_openings (token, schedule_id, planned_date, planned_time) VALUES (?, ?, ?, ?);', [token, schedule.id, date, '18:00']);
      setNow('2026-03-01T12:30:00');
      await expect(schedules.save({ ...schedule, productId: 'missing' })).rejects.toThrow('schedule requires an active product');

      expect(await schedules.findById(schedule.id)).toEqual(schedule);
      expect(await sql.query('SELECT valid_through FROM intake_schedule_versions;')).toEqual([{ valid_through: null }]);
      expect(await deps.intakes.findByDate(date)).toHaveLength(4);
      expect(await deps.intakes.findReminderKey!(token)).toMatchObject({ plannedTime: '18:00' });
    } finally { db.close(); }
  });

  it('deja las tomas del resto del día cuando una temporal termina hoy sin finalización explícita', async () => {
    const { db, schedules, deps, setNow } = await setupValidity();
    try {
      const date = '2026-03-02';
      setNow(`${date}T14:30:00`);
      await findDailyIntakes(deps, date);
      const existing = await schedules.findById(schedule.id);
      if (existing === null) throw new Error('missing schedule');
      const temporary = editScheduleFields(existing, {
        productId: existing.productId,
        doseAmount: existing.doseAmount,
        doseUnit: existing.doseUnit,
        scheduleKind: 'temporary',
        cyclePattern: null,
        times: [...existing.times],
        frequency: existing.frequency,
        weekdays: [...existing.weekdays],
        startDate: existing.startDate,
        endDate: date,
      });
      if ('kind' in temporary) throw temporary;
      await schedules.save(temporary);

      const afterSave = await findDailyIntakes(deps, date);
      if (!afterSave.ok) throw new Error('expected daily intakes');
      expect(afterSave.value.map((row) => row.plannedTime).sort()).toEqual(['08:00', '12:00', '18:00', '21:00']);
    } finally {
      db.close();
    }
  });

  it('no regenera tomas pendientes tras finalizar hoy pasado el instante de corte', async () => {
    const { db, schedules, deps, setNow } = await setupValidity();
    try {
      const date = '2026-03-02';
      setNow(`${date}T14:30:00`);
      const beforeFinalize = await findDailyIntakes(deps, date);
      expect(beforeFinalize.ok && beforeFinalize.value?.map((row) => row.plannedTime).sort())
        .toEqual(['08:00', '12:00', '18:00', '21:00']);

      const existing = await schedules.findById(schedule.id);
      if (existing === null) throw new Error('missing schedule');
      const updated = editScheduleFields(existing, {
        productId: existing.productId,
        doseAmount: existing.doseAmount,
        doseUnit: existing.doseUnit,
        scheduleKind: existing.scheduleKind,
        cyclePattern: existing.cyclePattern,
        times: [...existing.times],
        frequency: existing.frequency,
        weekdays: [...existing.weekdays],
        startDate: existing.startDate,
        endDate: date,
      });
      if ('kind' in updated) throw updated;
      await schedules.save(updated, { boundThroughInstantOnEndDate: true });

      const afterFinalize = await findDailyIntakes(deps, date);
      expect(afterFinalize).toMatchObject({ ok: true });
      if (!afterFinalize.ok) return;
      const times = afterFinalize.value.map((row) => row.plannedTime).sort();
      expect(times).not.toContain('18:00');
      expect(times).not.toContain('21:00');

      await findDailyIntakes(deps, date);
      const afterReload = await findDailyIntakes(deps, date);
      if (!afterReload.ok) throw new Error('expected daily intakes');
      expect(afterReload.value.map((row) => row.plannedTime).sort()).toEqual(times);
    } finally {
      db.close();
    }
  });

  it('conserva el límite civil inclusivo de las versiones creadas antes de añadir los instantes', async () => {
    const db = new SQL.Database();
    try {
      const sql = executor(db);
      await sql.execute(`CREATE TABLE intake_schedule_versions (
        id INTEGER PRIMARY KEY AUTOINCREMENT, schedule_id TEXT NOT NULL, known_from TEXT NOT NULL,
        valid_through TEXT, product_id TEXT NOT NULL, product_name TEXT NOT NULL,
        dose_amount TEXT NOT NULL, dose_unit TEXT NOT NULL, schedule_json TEXT NOT NULL
      );`);
      await sql.execute(`INSERT INTO intake_schedule_versions
        (schedule_id, known_from, valid_through, product_id, product_name, dose_amount, dose_unit, schedule_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [schedule.id, '2026-03-01', '2026-03-01', product.id, product.name, '1', 'unidad', JSON.stringify(schedule)]);
      await migrateUserSchema(sql);
      await migrateUserSchema(sql);
      const consent = createSqliteConsentRepository(sql);
      await consent.save({ grantedAt: new Date('2026-03-01T07:00:00').toISOString(),
        purposeVersion: PRIVACY_PURPOSE_VERSION, withdrawnAt: null });
      const deps = { intakes: createSqliteIntakeRepository(sql), consent,
        schedules: createSqliteIntakeScheduleSource(sql), clock: () => new Date('2026-03-02T22:00:00') };
      expect(await findIntakeHistory(deps, { fromDate: '2026-03-01', throughDate: '2026-03-02' }))
        .toMatchObject({ ok: true, value: [
          { plannedDate: '2026-03-01', plannedTime: '21:00' },
          { plannedDate: '2026-03-01', plannedTime: '18:00' },
          { plannedDate: '2026-03-01', plannedTime: '12:00' },
          { plannedDate: '2026-03-01', plannedTime: '08:00' },
        ] });
    } finally { db.close(); }
  });
});
