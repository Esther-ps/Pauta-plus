import { describe, expect, it } from 'vitest';
import { migrateUserSchema } from '../sqlite/migrate-user-schema.js';
import { createSqlJsExecutor } from '../../platform/sqlite/sqljs-sqlite-executor.js';
import { createSqliteReminderOpeningStore } from './sqlite-reminder-opening-store.js';

describe('sqlite reminder opening store', () => {
  it('guarda el token de una ocurrencia y lo retira con el horario', async () => {
    const { executor } = await createSqlJsExecutor();
    await migrateUserSchema(executor);
    const store = createSqliteReminderOpeningStore(executor);
    const occurrence = { scheduleId: 'schedule-demo', plannedDate: '2026-12-10', plannedTime: '09:00' };

    await store.save('11111111-1111-4111-8111-111111111111', occurrence);
    await store.save('22222222-2222-4222-8222-222222222222', occurrence);
    await store.save('33333333-3333-4333-8333-333333333333', {
      ...occurrence,
      plannedDate: '2026-12-11',
    });

    const rows = await executor.query<{ token: string; planned_date: string }>(
      'SELECT token, planned_date FROM reminder_openings ORDER BY planned_date;',
    );
    expect(rows).toEqual([
      { token: '22222222-2222-4222-8222-222222222222', planned_date: '2026-12-10' },
      { token: '33333333-3333-4333-8333-333333333333', planned_date: '2026-12-11' },
    ]);

    await store.deleteSlot({ scheduleId: occurrence.scheduleId, time: occurrence.plannedTime });
    expect(await executor.query('SELECT token FROM reminder_openings;')).toEqual([]);
  });
});
