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
];

describe('matriz de recordatorios locales en iPhone', () => {
  it('la matriz de iPhone deja pendientes las filas de dispositivo', () => {
    expect(matrix).toContain('Recordatorio de pauta+');
    expect(matrix).toContain('Abre la aplicación para consultar el detalle.');
    expect(matrix).toContain('nombre de producto');
    expect(matrix).not.toMatch(/- \[x\]/i);

    const lines = matrix.split(/\r?\n/).filter((line) => line.startsWith('| IOS-'));
    expect(lines.map((line) => line.split('|')[1]?.trim())).toEqual(deviceRows);
    for (const line of lines) {
      expect(line).toContain('| - [ ] |');
      expect(line).toContain('| Pendiente |');
    }
  });
});
