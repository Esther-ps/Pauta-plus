import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../capacitor.config.ts';

const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

const productionMajors: Record<string, string> = {
  '@capacitor-community/sqlite': '8',
  '@capacitor/android': '9',
  '@capacitor/app': '9',
  '@capacitor/camera': '9',
  '@capacitor/core': '9',
  '@capacitor/filesystem': '9',
  '@capacitor/ios': '9',
  '@capacitor/local-notifications': '9',
  '@capacitor/share': '9',
  'jeep-sqlite': '2',
  jspdf: '4',
  'jspdf-autotable': '5',
  'posthog-js': '1',
  react: '19',
  'react-dom': '19',
  zustand: '5',
};

function major(version: string): string {
  const match = /^\^?(\d+)\./.exec(version);
  if (!match) {
    throw new Error(`version sin mayor: ${version}`);
  }
  return match[1];
}

function isGitIgnored(path: string): boolean {
  const result = spawnSync('git', ['check-ignore', '-q', '--', path], { encoding: 'utf8' });
  if (result.error) {
    throw result.error;
  }
  return result.status === 0;
}

describe('arranque de la plataforma iOS', () => {
  it('declares a capacitor 9 ios package without extra production dependencies', () => {
    expect(Object.keys(packageJson.dependencies).sort()).toEqual(Object.keys(productionMajors).sort());
    for (const [name, expectedMajor] of Object.entries(productionMajors)) {
      expect(major(packageJson.dependencies[name] ?? '')).toBe(expectedMajor);
    }
    expect(major(packageJson.devDependencies['@capacitor/cli'] ?? '')).toBe('9');
  });

  it('keeps plus.pauta.app on the config and the ios target', () => {
    const infoPlist = readFileSync('ios/App/App/Info.plist', 'utf8');
    const pbxproj = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');
    const bundleIds = [...pbxproj.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)].map((match) =>
      match[1]?.trim(),
    );

    expect(config.appId).toBe('plus.pauta.app');
    expect(config.appName).toBe('pauta+');
    expect(infoPlist).toContain('<key>CFBundleDisplayName</key>');
    expect(infoPlist).toContain('<string>pauta+</string>');
    expect(bundleIds.length).toBeGreaterThan(0);
    expect(new Set(bundleIds)).toEqual(new Set(['plus.pauta.app']));
  });

  it('commits the ios project and ignores pods and build output', () => {
    const project = 'ios/App/App.xcodeproj/project.pbxproj';
    expect(existsSync(project)).toBe(true);
    expect(existsSync('ios/App/Podfile')).toBe(true);
    expect(isGitIgnored(project)).toBe(false);
    expect(isGitIgnored('ios/App/Podfile')).toBe(false);
    expect(isGitIgnored('ios/App/Pods/Manifest.lock')).toBe(true);
    expect(isGitIgnored('ios/App/build/App.app')).toBe(true);
    expect(isGitIgnored('ios/DerivedData/Build/Products/App')).toBe(true);
    expect(isGitIgnored('ios/App/App.xcodeproj/xcuserdata/local.xcuserdatad/UserInterfaceState.xcuserstate')).toBe(true);
  });

  it('sets the ios webview background to the canvas color', () => {
    const launchScreen = readFileSync('ios/App/App/Base.lproj/LaunchScreen.storyboard', 'utf8');
    expect(config.ios?.backgroundColor).toBe('#070F1F');
    expect(config.android?.backgroundColor).toBe('#070F1F');
    expect(launchScreen).toContain('red="0.027450980392156862"');
    expect(launchScreen).toContain('green="0.058823529411764705"');
    expect(launchScreen).toContain('blue="0.12156862745098039"');
  });

  it('keeps android backup disabled and cap sync on android', () => {
    const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    expect(manifest).toContain('android:allowBackup="false"');
    expect(packageJson.scripts['cap:sync']).toBe('cap sync android');
    expect(packageJson.scripts['cap:sync:ios']).toBe('cap sync ios');
    expect(packageJson.scripts['ios:prepare']).toBe('pnpm run build && pnpm run cap:sync:ios');
  });

  it('presents local notifications as banner, list and sound', () => {
    const infoPlist = readFileSync('ios/App/App/Info.plist', 'utf8');
    expect(config.plugins?.LocalNotifications).toEqual({
      presentationOptions: ['banner', 'list', 'sound'],
    });
    expect(infoPlist).not.toContain('UIBackgroundModes');
    expect(infoPlist).not.toContain('remote-notification');
  });

  it('places the ios database outside automatic backup without encryption', () => {
    expect(config.plugins?.CapacitorSQLite).toEqual({
      iosDatabaseLocation: 'Library/CapacitorDatabase',
    });
  });
});
