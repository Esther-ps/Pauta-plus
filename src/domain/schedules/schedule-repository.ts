import type { Schedule } from './schedule.js';

export type ScheduleRepository = {
  findAll(): Promise<Schedule[]>;
  findById(id: string): Promise<Schedule | null>;
  save(schedule: Schedule): Promise<void>;
  deleteById(id: string): Promise<void>;
};
