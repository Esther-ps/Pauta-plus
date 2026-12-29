import { civilDateAt } from '../intakes/intake.js';
import { findNextReminder } from './find-next-reminder.js';
import type { PostponedScheduleReminder, ScheduleReminder } from './notification-scheduler.js';
import type { ScheduleWeekday } from '../schedules/schedule.js';

export const IOS_REPEAT_BRIDGE_WEEKS = 8;

export type IosCalendarMatch = {
  year?: number;
  month?: number;
  day?: number;
  weekday?: number;
  hour: number;
  minute: number;
};

export type IosNoticePlan = {
  key: string;
  match: IosCalendarMatch;
  nextFire: Date;
  repeating: boolean;
  kind: 'schedule' | 'repeat' | 'postponed';
  plannedDate: string;
  plannedTime: string;
  reminder: ScheduleReminder;
  postponedUntil: string | null;
};

export type PlanIosRemindersInput = {
  rules: readonly ScheduleReminder[];
  postponements: readonly PostponedScheduleReminder[];
  now: Date;
  capacity: number;
};

function addCivilDays(civilDate: string, days: number): string {
  const [year, month, day] = civilDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function domainWeekday(civilDate: string): ScheduleWeekday {
  const [year, month, day] = civilDate.split('-').map(Number);
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() || 7) as ScheduleWeekday;
}

export function appleWeekday(day: ScheduleWeekday): number {
  return day === 7 ? 1 : day + 1;
}

function clockParts(time: string): { hour: number; minute: number } {
  const [hour, minute] = time.split(':').map(Number);
  return { hour, minute };
}

function localDateTime(civilDate: string, time: string): Date {
  return new Date(`${civilDate}T${time}:00`);
}

function calendarOf(date: Date): IosCalendarMatch {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

function occurrenceKey(scheduleId: string, plannedDate: string, plannedTime: string): string {
  return `${scheduleId}\u0000${plannedDate}\u0000${plannedTime}`;
}

function reminderCalendar(reminder: ScheduleReminder) {
  return {
    status: 'active' as const,
    startDate: reminder.startDate,
    endDate: reminder.endDate,
    frequency: reminder.frequency,
    weekdays: reminder.weekdays,
    times: [reminder.time],
    scheduleKind: reminder.scheduleKind,
    cyclePattern: reminder.cyclePattern,
  };
}

function indefinite(reminder: ScheduleReminder, today: string): boolean {
  return reminder.scheduleKind === 'continuous'
    && reminder.endDate === null
    && reminder.cyclePattern === null
    && reminder.startDate <= today;
}

function oneOff(input: {
  reminder: ScheduleReminder;
  plannedDate: string;
  plannedTime: string;
  nextFire: Date;
  kind: 'schedule' | 'postponed';
  postponedUntil: string | null;
}): IosNoticePlan {
  const prefix = input.kind === 'postponed' ? 'postponed' : 'schedule';
  return {
    key: `${prefix}\u0000${input.reminder.scheduleId}\u0000${input.plannedDate}\u0000${input.plannedTime}`,
    match: calendarOf(input.nextFire),
    nextFire: input.nextFire,
    repeating: false,
    kind: input.kind,
    plannedDate: input.plannedDate,
    plannedTime: input.plannedTime,
    reminder: input.reminder,
    postponedUntil: input.postponedUntil,
  };
}

function nextWeekdayFire(now: Date, time: string, startDate: string, weekday: ScheduleWeekday): Date {
  let civilDate = civilDateAt(now) > startDate ? civilDateAt(now) : startDate;
  for (let step = 0; step < 14; step += 1) {
    if (domainWeekday(civilDate) === weekday) {
      const at = localDateTime(civilDate, time);
      if (at > now) return at;
    }
    civilDate = addCivilDays(civilDate, 1);
  }
  return localDateTime(civilDate, time);
}

function repeatingWeekdayPlan(
  reminder: ScheduleReminder,
  weekday: ScheduleWeekday,
  now: Date,
): IosNoticePlan {
  const { hour, minute } = clockParts(reminder.time);
  const nextFire = nextWeekdayFire(now, reminder.time, reminder.startDate, weekday);
  return {
    key: `repeat\u0000weekly\u0000${reminder.scheduleId}\u0000${reminder.time}\u0000${weekday}`,
    match: { weekday: appleWeekday(weekday), hour, minute },
    nextFire,
    repeating: true,
    kind: 'repeat',
    plannedDate: civilDateAt(nextFire),
    plannedTime: reminder.time,
    reminder,
    postponedUntil: null,
  };
}

function dailyPlan(reminder: ScheduleReminder, now: Date): IosNoticePlan {
  const { hour, minute } = clockParts(reminder.time);
  const today = civilDateAt(now);
  const start = today > reminder.startDate ? today : reminder.startDate;
  let nextFire = localDateTime(start, reminder.time);
  if (nextFire <= now) nextFire = localDateTime(addCivilDays(civilDateAt(nextFire), 1), reminder.time);
  return {
    key: `repeat\u0000daily\u0000${reminder.scheduleId}\u0000${reminder.time}`,
    match: { hour, minute },
    nextFire,
    repeating: true,
    kind: 'repeat',
    plannedDate: civilDateAt(nextFire),
    plannedTime: reminder.time,
    reminder,
    postponedUntil: null,
  };
}

function postponedWeekdayPlans(
  reminder: ScheduleReminder,
  postponements: readonly PostponedScheduleReminder[],
  now: Date,
): IosNoticePlan[] {
  const plans: IosNoticePlan[] = [];
  const covered = new Set<ScheduleWeekday>();
  for (const postponement of postponements) {
    const at = new Date(postponement.postponedUntil);
    if (Number.isNaN(at.getTime()) || at <= now) continue;
    const weekday = domainWeekday(postponement.plannedDate);
    covered.add(weekday);
    plans.push(oneOff({
      reminder,
      plannedDate: postponement.plannedDate,
      plannedTime: postponement.plannedTime,
      nextFire: at,
      kind: 'postponed',
      postponedUntil: postponement.postponedUntil,
    }));
    let civilDate = civilDateAt(now) > reminder.startDate ? civilDateAt(now) : reminder.startDate;
    while (civilDate < postponement.plannedDate) {
      if (domainWeekday(civilDate) === weekday) {
        const nextFire = localDateTime(civilDate, reminder.time);
        if (nextFire > now) {
          plans.push(oneOff({
            reminder,
            plannedDate: civilDate,
            plannedTime: reminder.time,
            nextFire,
            kind: 'schedule',
            postponedUntil: null,
          }));
        }
      }
      civilDate = addCivilDays(civilDate, 1);
    }
    let found = 0;
    let cursor = addCivilDays(postponement.plannedDate, 1);
    while (found < IOS_REPEAT_BRIDGE_WEEKS) {
      if (domainWeekday(cursor) === weekday) {
        const nextFire = localDateTime(cursor, reminder.time);
        if (nextFire > now) {
          plans.push(oneOff({
            reminder,
            plannedDate: cursor,
            plannedTime: reminder.time,
            nextFire,
            kind: 'schedule',
            postponedUntil: null,
          }));
          found += 1;
        }
      }
      cursor = addCivilDays(cursor, 1);
    }
  }
  const weekdays = reminder.frequency === 'daily'
    ? [1, 2, 3, 4, 5, 6, 7] as const
    : reminder.weekdays;
  for (const weekday of weekdays) {
    if (covered.has(weekday)) continue;
    plans.push(repeatingWeekdayPlan(reminder, weekday, now));
  }
  return plans;
}

function individualPlans(
  rules: readonly ScheduleReminder[],
  postponed: ReadonlySet<string>,
  now: Date,
  capacity: number,
): { plans: IosNoticePlan[]; more: boolean } {
  const cursors = rules.map((reminder) => ({ reminder, after: now }));
  const plans: IosNoticePlan[] = [];
  let more = false;
  while (cursors.length > 0 && plans.length <= capacity) {
    let bestIndex = -1;
    let bestAt: Date | null = null;
    for (let index = 0; index < cursors.length; index += 1) {
      const at = findNextReminder(reminderCalendar(cursors[index].reminder), cursors[index].after, cursors[index].reminder.time);
      if (at === null) continue;
      if (bestAt === null || at.getTime() < bestAt.getTime()) {
        bestIndex = index;
        bestAt = at;
      }
    }
    if (bestIndex < 0 || bestAt === null) break;
    const reminder = cursors[bestIndex].reminder;
    cursors[bestIndex] = { reminder, after: bestAt };
    const plannedDate = civilDateAt(bestAt);
    if (postponed.has(occurrenceKey(reminder.scheduleId, plannedDate, reminder.time))) continue;
    if (plans.length === capacity) {
      more = true;
      break;
    }
    plans.push(oneOff({
      reminder,
      plannedDate,
      plannedTime: reminder.time,
      nextFire: bestAt,
      kind: 'schedule',
      postponedUntil: null,
    }));
  }
  return { plans, more };
}

export function planIosReminders(input: PlanIosRemindersInput): { plans: readonly IosNoticePlan[]; limited: boolean } {
  const today = civilDateAt(input.now);
  const bySlot = new Map<string, PostponedScheduleReminder[]>();
  for (const postponement of input.postponements) {
    const at = new Date(postponement.postponedUntil);
    if (Number.isNaN(at.getTime()) || at <= input.now) continue;
    const key = `${postponement.scheduleId}\u0000${postponement.plannedTime}`;
    const list = bySlot.get(key) ?? [];
    list.push(postponement);
    bySlot.set(key, list);
  }
  const repeatingRules: ScheduleReminder[] = [];
  const singleRules: ScheduleReminder[] = [];
  for (const reminder of input.rules) {
    const repeats = indefinite(reminder, today)
      && (reminder.frequency === 'daily' || (reminder.frequency === 'weekly' && reminder.weekdays.length > 0));
    if (repeats) repeatingRules.push(reminder);
    else singleRules.push(reminder);
  }
  const plans: IosNoticePlan[] = [];
  const postponedKeys = new Set<string>();
  for (const reminder of repeatingRules) {
    const slotPostponements = bySlot.get(`${reminder.scheduleId}\u0000${reminder.time}`) ?? [];
    for (const postponement of slotPostponements) {
      postponedKeys.add(occurrenceKey(postponement.scheduleId, postponement.plannedDate, postponement.plannedTime));
    }
    if (slotPostponements.length === 0 && reminder.frequency === 'daily') {
      plans.push(dailyPlan(reminder, input.now));
      continue;
    }
    plans.push(...postponedWeekdayPlans(reminder, slotPostponements, input.now));
  }
  for (const [key, slotPostponements] of bySlot) {
    const [scheduleId, plannedTime] = key.split('\u0000');
    const stored = input.rules.find((rule) => rule.scheduleId === scheduleId && rule.time === plannedTime);
    if (stored !== undefined && indefinite(stored, today) && (stored.frequency === 'daily' || stored.frequency === 'weekly')) {
      continue;
    }
    const reminder = stored ?? {
      scheduleId,
      time: plannedTime,
      scheduleKind: 'temporary' as const,
      cyclePattern: null,
      frequency: 'daily' as const,
      weekdays: [],
      startDate: slotPostponements[0]?.plannedDate ?? today,
      endDate: null,
    };
    for (const postponement of slotPostponements) {
      postponedKeys.add(occurrenceKey(postponement.scheduleId, postponement.plannedDate, postponement.plannedTime));
      const at = new Date(postponement.postponedUntil);
      plans.push(oneOff({
        reminder,
        plannedDate: postponement.plannedDate,
        plannedTime: postponement.plannedTime,
        nextFire: at,
        kind: 'postponed',
        postponedUntil: postponement.postponedUntil,
      }));
    }
  }
  const individuals = individualPlans(singleRules, postponedKeys, input.now, input.capacity);
  plans.push(...individuals.plans);
  plans.sort((left, right) => left.nextFire.getTime() - right.nextFire.getTime() || left.key.localeCompare(right.key));
  const kept = plans.slice(0, Math.max(input.capacity, 0));
  return { plans: kept, limited: individuals.more || plans.length > input.capacity };
}

export function occurrenceForRepeatingNotice(
  now: Date,
  slotTime: string,
  frequency: 'daily' | 'weekly',
  weekdays: readonly ScheduleWeekday[],
): { plannedDate: string; plannedTime: string } {
  let civilDate = civilDateAt(now);
  const todayFire = localDateTime(civilDate, slotTime);
  if (now < todayFire) civilDate = addCivilDays(civilDate, -1);
  if (frequency === 'weekly') {
    for (let step = 0; step < 7; step += 1) {
      const candidate = addCivilDays(civilDate, -step);
      if (weekdays.includes(domainWeekday(candidate))) {
        return { plannedDate: candidate, plannedTime: slotTime };
      }
    }
  }
  return { plannedDate: civilDate, plannedTime: slotTime };
}
