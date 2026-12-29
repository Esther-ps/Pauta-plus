import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const matrix = readFileSync('docs/validation/ios-local-reminders-matrix.md', 'utf8');

const deviceRows = [
  'IOS-PERM-01',
  'IOS-ONCE-01',
  'IOS-REP-01',
  'IOS-DENY-01',
  'IOS-POST-01',
  'IOS-CAN-01',
  'IOS-REOPEN-01',
  'IOS-TEXT-01',
  'IOS-OFFLINE-01',
  'IOS-LIMIT-01',
  'IOS-TECH-01',
  'IOS-POST-02',
  'IOS-PAYLOAD-01',
  'IOS-WINDOW-01',
  'IOS-PAUSE-01',
  'IOS-SET-01',
  'IOS-SCAN-01',
];

const passedRows = [
  'IOS-PERM-01',
  'IOS-ONCE-01',
  'IOS-TEXT-01',
  'IOS-OFFLINE-01',
  'IOS-PAUSE-01',
  'IOS-SET-01',
  'IOS-SCAN-01',
];

describe('matriz de recordatorios locales en iPhone', () => {
  it('marca solo las filas contrastadas en el iPhone y deja pendiente el resto', () => {
    expect(matrix).toContain('Recordatorio de pauta+');
    expect(matrix).toContain('Abre la aplicación para consultar el detalle.');
    expect(matrix).toContain('nombre de producto');
    expect(matrix).toContain('no en modo avión');
    expect(matrix).toContain('llegaron en modo avión');

    const lines = matrix.split(/\r?\n/).filter((line) => line.startsWith('| IOS-'));
    expect(lines.map((line) => line.split('|')[1]?.trim())).toEqual(deviceRows);
    for (const line of lines) {
      const id = line.split('|')[1]?.trim();
      if (passedRows.includes(id ?? '')) {
        expect(line).toContain('| - [x] |');
        expect(line).toContain('| Superada |');
      } else {
        expect(line).toContain('| - [ ] |');
        expect(line).toContain('| Pendiente |');
      }
    }
  });
});
