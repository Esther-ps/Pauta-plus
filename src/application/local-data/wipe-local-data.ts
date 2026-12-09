import type { LocalDataWiper } from '../../domain/local-data/local-data-wiper.js';
import { technicalUnexpected, type Result } from '../result.js';

export type WipeLocalDataDeps = {
  wiper: LocalDataWiper;
};

export async function wipeLocalData(deps: WipeLocalDataDeps): Promise<Result<null>> {
  try {
    await deps.wiper.wipeAll();
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: null };
}