import { describe, expect, it } from 'vitest';
import { createSqliteLocalDataWiper } from '../local-data/sqlite-local-data-wiper.js';
import { closeScheduleVersion, openScheduleVersion } from '../intakes/schedule-version-storage.js';
import { migrateUserSchema } from '../sqlite/migrate-user-schema.js';
import { createSqlJsExecutor } from '../../platform/sqlite/sqljs-sqlite-executor.js';
import type { Schedule } from '../../domain/schedules/schedule.js';
import { wipeLocalData } from '../../application/local-data/wipe-local-data.js';
import { createSqliteReminderPostponementRepository } from './sqlite-reminder-postponement-repository.js';

const schedule: Schedule = {
  id: 'schedule-demo',
  productId: 'product-demo',
  doseAmount: '1',
  doseUnit: 'unidad',
  scheduleKind: 'continuous',
  cyclePattern: null,
  times: ['08:00'],
  frequency: 'daily',
  weekdays: [],
  startDate: '2026-03-01',
  endDate: null,
  status: 'active',
};

const occurrence = {
  scheduleId: schedule.id,
  plannedDate: '2026-03-02',
  plannedTime: '08:00',
};

describe('sqlite reminder postponement repository', () => {
  it('migra la tabla, hace upsert y persiste entre aperturas', async () => {
    const first = await createSqlJsExecutor();
    await migrateUserSchema(first.executor);
    const repo1 = createSqliteReminderPostponementRepository(first.executor);

    await repo1.save({ ...occurrence, postponedUntil: '2026-03-02T08:05:00.000Z' });
    await repo1.save({ ...occurrence, postponedUntil: '2026-03-02T08:10:00.000Z' });

    const snapshot = first.exportDatabase();
    first.close();

    const second = await createSqlJsExecutor(snapshot);
    await migrateUserSchema(second.executor);
    const repo2 = createSqliteReminderPostponementRepository(second.executor);

    expect(await repo2.findByOccurrence(occurrence)).toEqual({
      ...occurrence,
      postponedUntil: '2026-03-02T08:10:00.000Z',
    });
    second.close();
  });

  it('lista solo aplazamientos vigentes y elimina por ocurrencia o globalmente', async () => {
    const handle = await createSqlJsExecutor();
    await migrateUserSchema(handle.executor);
    const repo = createSqliteReminderPostponementRepository(handle.executor);
    const other = { ...occurrence, plannedTime: '12:00' };

    await repo.save({ ...occurrence, postponedUntil: '2026-03-02T08:05:00.000Z' });
    await repo.save({ ...other, postponedUntil: '2026-03-02T12:30:00.000Z' });
    await repo.save({
      scheduleId: schedule.id,
      plannedDate: '2026-03-03',
      plannedTime: '08:00',
      postponedUntil: '2026-03-02T07:00:00.000Z',
    });

    expect(await repo.findAllActive(new Date('2026-03-02T08:00:00.000Z'))).toEqual([
      { ...occurrence, postponedUntil: '2026-03-02T08:05:00.000Z' },
      { ...other, postponedUntil: '2026-03-02T12:30:00.000Z' },
    ]);

    await repo.deleteByOccurrence(occurrence);
    expect(await repo.findByOccurrence(occurrence)).toBeNull();
    expect(await repo.findAllActive(new Date('2026-03-02T08:00:00.000Z'))).toHaveLength(1);

    await repo.deleteAll();
    expect(await repo.findAllActive(new Date('2026-03-02T08:00:00.000Z'))).toHaveLength(0);
    handle.close();
  });

  it('el wiper y el cierre de versión retiran aplazamientos como con reminder_openings', async () => {
    const handle = await createSqlJsExecutor();
    await migrateUserSchema(handle.executor);
    const repo = createSqliteReminderPostponementRepository(handle.executor);
    const wiper = createSqliteLocalDataWiper(handle.executor);

    await handle.executor.execute(
      "INSERT INTO products (id, name, product_type, presentation, concentration, notes, active, cima_nregistro) VALUES ('product-demo','Producto ficticio','medication','comprimido',NULL,NULL,1,NULL);",
    );
    await handle.executor.execute(
      "INSERT INTO schedules VALUES ('schedule-demo','product-demo','1','unidad','[\"08:00\"]','daily','[]','2026-03-01',NULL,'active','continuous',NULL);",
    );
    await openScheduleVersion(handle.executor, schedule, new Date('2026-03-01T07:00:00'));
    await repo.save({ ...occurrence, postponedUntil: '2026-03-02T18:00:00.000Z' });
    const futureOccurrence = {
      scheduleId: schedule.id,
      plannedDate: '2026-03-10',
      plannedTime: '18:00',
    };
    await repo.save({
      ...futureOccurrence,
      postponedUntil: '2026-03-10T18:30:00.000Z',
    });

    await closeScheduleVersion(handle.executor, schedule.id, new Date('2026-03-10T12:00:00'));
    expect(await repo.findByOccurrence(futureOccurrence)).toBeNull();
    expect(await repo.findByOccurrence(occurrence)).toEqual({
      ...occurrence,
      postponedUntil: '2026-03-02T18:00:00.000Z',
    });

    await repo.save({ ...occurrence, postponedUntil: '2026-03-02T18:00:00.000Z' });
    expect(await wipeLocalData({ wiper })).toMatchObject({ ok: true });
    expect(await repo.findAllActive(new Date('2026-03-01T00:00:00.000Z'))).toHaveLength(0);
    handle.close();
  });
});