import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const foregroundPaths = [
  'android/app/src/main/res/drawable/ic_launcher_foreground.xml',
  'android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml',
] as const;

describe('icono Android', () => {
  it('usa Azul noche y acento ámbar en todos los primeros planos del launcher', () => {
    for (const path of foregroundPaths) {
      const xml = readFileSync(path, 'utf8');
      expect(xml).toContain('#E8A317');
      expect(xml).toContain('#0B1733');
      expect(xml).not.toContain('#22C55E');
      expect(xml).not.toMatch(/22c55e/i);
    }
  });
});