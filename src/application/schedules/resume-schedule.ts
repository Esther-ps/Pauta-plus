import { resumeSchedule as resumeScheduleState } from '../../domain/schedules/schedule.js';
import type { Result } from '../result.js';
import type { ScheduleProductDeps } from './schedule-access.js';
import { changeScheduleState } from './schedule-state.js';
import type { ScheduleView } from './schedule-view.js';

export async function resumeSchedule(
  deps: ScheduleProductDeps,
  command: Readonly<{ id: string }>,
): Promise<Result<ScheduleView>> {
  return changeScheduleState(deps, command.id, resumeScheduleState);
}
