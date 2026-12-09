import type { ConsentRecord } from './consent-record.js';

export type ConsentRepository = {
  save(record: ConsentRecord): Promise<void>;
  findCurrent(): Promise<ConsentRecord | null>;
};