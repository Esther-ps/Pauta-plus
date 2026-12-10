import type { Schedule, ScheduleWeekday } from '../schedules/schedule.js';

type ReminderCalendar = Pick<
  Schedule,
  'status' | 'startDate' | 'endDate' | 'frequency' | 'weekdays' | 'times'
>;

export function findNextReminder(
  schedule: ReminderCalendar,
  after: Date,
  time?: string,
): Date | null {
  if (schedule.status !== 'active') {
    return null;
  }
  const today = [
    String(after.getFullYear()).padStart(4, '0'),
    String(after.getMonth() + 1).padStart(2, '0'),
    String(after.getDate()).padStart(2, '0'),
  ].join('-');
  const start = today > schedule.startDate ? today : schedule.startDate;
  const end = schedule.frequency === 'once' ? schedule.startDate : schedule.endDate;
  const day = new Date(`${start}T00:00:00Z`);
  const times = time === undefined ? [...schedule.times].sort() : [time];

  while (day.getUTCFullYear() <= 9999) {
    const civilDate = day.toISOString().slice(0, 10);
    if (end !== null && civilDate > end) {
      return null;
    }

    const weekday = (day.getUTCDay() || 7) as ScheduleWeekday;
    if (schedule.frequency !== 'weekly' || schedule.weekdays.includes(weekday)) {
      for (const localTime of times) {
        const occurrence = new Date(`${civilDate}T${localTime}:00`);
        const [hour, minute] = localTime.split(':').map(Number);
        if (
          occurrence > after &&
          occurrence.getHours() === hour &&
          occurrence.getMinutes() === minute &&
          occurrence.getDate() === day.getUTCDate()
        ) {
          return occurrence;
        }
      }
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return null;
}
