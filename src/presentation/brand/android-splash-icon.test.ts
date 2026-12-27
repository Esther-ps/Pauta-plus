import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAUTA_DAILY_TAGLINE } from './brand-content.js';

const styles = readFileSync('android/app/src/main/res/values/styles.xml', 'utf8');
const colors = readFileSync('android/app/src/main/res/values/ic_launcher_background.xml', 'utf8');
const script = readFileSync('scripts/generate-android-splash-composite.ps1', 'utf8');
const capacitorTs = readFileSync('capacitor.config.ts', 'utf8');
const indexHtml = readFileSync('index.html', 'utf8');

describe('splash nativo Android', () => {
  it('usa el isotipo compuesto y el lienzo en el tema de arranque', () => {
    expect(styles).toContain('name="windowSplashScreenAnimatedIcon">@drawable/splash_composite');
    expect(styles).toContain('name="windowSplashScreenBackground">@color/splash_screen_background');
    expect(styles).toContain('name="windowSplashScreenIconBackgroundColor">@color/splash_screen_background');
    expect(styles).toContain('android:windowBackground">@color/splash_screen_background');
    expect(colors).toContain('name="splash_screen_background">#070F1F');
  });

  it('genera solo el isotipo en un lienzo de 432', () => {
    expect(script).toContain('$size = 432');
    expect(script).not.toContain(PAUTA_DAILY_TAGLINE);
    const png = readFileSync('android/app/src/main/res/drawable-nodpi/splash_composite_image.png');
    expect(png.readUInt32BE(16)).toBe(432);
    expect(png.readUInt32BE(20)).toBe(432);
  });

  it('pinta el WebView y el documento con el mismo lienzo', () => {
    expect(capacitorTs).toContain("backgroundColor: '#070F1F'");
    expect(indexHtml).toMatch(/html,\s*body\s*\{[^}]*background-color:\s*#070F1F/s);
  });
});
