import { describe, expect, it } from 'vitest';
import type { ScheduleReminder } from '../../domain/notifications/notification-scheduler.js';
import { migrateUserSchema } from '../sqlite/migrate-user-schema.js';
import { createSqlJsExecutor } from '../../platform/sqlite/sqljs-sqlite-executor.js';
import { createSqliteReminderOpeningStore, type ReminderOpeningRecord } from './sqlite-reminder-opening-store.js';

const reminder: ScheduleReminder = {
  scheduleId: 'schedule-demo',
  time: '09:00',
  scheduleKind: 'temporary',
  cyclePattern: null,
  frequency: 'daily',
  weekdays: [],
  startDate: '2026-12-10',
  endDate: '2026-12-12',
};

function record(token: string, plannedDate: string): ReminderOpeningRecord {
  return {
    token,
    kind: 'schedule',
    notificationId: plannedDate.endsWith('10') ? 11 : 12,
    firesAt: `${plannedDate}T09:00:00.000Z`,
    occurrence: { scheduleId: reminder.scheduleId, plannedDate, plannedTime: '09:00' },
    slotTime: '09:00',
    reminder,
    postponedUntil: null,
  };
}

describe('sqlite reminder opening store', () => {
  it('guarda la regla para reconciliar y la retira con el horario', async () => {
    const { executor } = await createSqlJsExecutor();
    await migrateUserSchema(executor);
    const store = createSqliteReminderOpeningStore(executor);

    await store.save(record('11111111-1111-4111-8111-111111111111', '2026-12-10'));
    await store.save(record('22222222-2222-4222-8222-222222222222', '2026-12-10'));
    await store.save(record('33333333-3333-4333-8333-333333333333', '2026-12-11'));

    expect((await store.list()).map((item) => [item.token, item.occurrence.plannedDate, item.reminder.frequency])).toEqual([
      ['22222222-2222-4222-8222-222222222222', '2026-12-10', 'daily'],
      ['33333333-3333-4333-8333-333333333333', '2026-12-11', 'daily'],
    ]);

    await store.deleteSlot({ scheduleId: reminder.scheduleId, time: '09:00' });
    expect(await store.list()).toEqual([]);
  });

  it('añade las columnas de reconciliación a una tabla ya creada', async () => {
    const { executor } = await createSqlJsExecutor();
    await executor.execute(`CREATE TABLE reminder_openings (
      token TEXT PRIMARY KEY NOT NULL,
      schedule_id TEXT NOT NULL,
      planned_date TEXT NOT NULL,
      planned_time TEXT NOT NULL
    );`);
    await migrateUserSchema(executor);
    const columns = await executor.query<{ name: string }>('PRAGMA table_info(reminder_openings);');
    expect(columns.map((column) => column.name)).toEqual(expect.arrayContaining([
      'kind', 'notification_id', 'fires_at', 'slot_time', 'schedule_kind', 'postponed_until',
    ]));
    const store = createSqliteReminderOpeningStore(executor);
    await store.save(record('22222222-2222-4222-8222-222222222222', '2026-12-10'));
    expect(await store.list()).toHaveLength(1);
  });
});
