import type { Schedule } from './schedule.js';

export type ScheduleSaveOptions = Readonly<{
  /** Cierra la vigencia al instante de corte cuando la fecha de fin es hoy (finalización explícita de crónica). */
  boundThroughInstantOnEndDate?: boolean;
}>;

export type ScheduleRepository = {
  findAll(): Promise<Schedule[]>;
  findById(id: string): Promise<Schedule | null>;
  save(schedule: Schedule, options?: ScheduleSaveOptions): Promise<void>;
  deleteById(id: string): Promise<void>;
};
