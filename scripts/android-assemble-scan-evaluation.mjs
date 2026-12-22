import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.PAUTA_INTERNAL_SCAN_EVAL = 'true';

const androidDir = resolve(fileURLToPath(new URL('..', import.meta.url)), 'android');
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : 'gradlew';

const result = spawnSync(gradlew, ['assembleDebug'], {
  cwd: androidDir,
  stdio: 'inherit',
  env: process.env,
  shell: process.platform === 'win32',
});

process.exit(result.status ?? 1);