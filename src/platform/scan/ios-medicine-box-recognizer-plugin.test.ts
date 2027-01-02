import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const plugin = readFileSync('ios/App/App/MedicineBoxRecognizerPlugin.swift', 'utf8');
const bridge = readFileSync('ios/App/App/MedicineBoxBridgeViewController.swift', 'utf8');
const capacitorView = readFileSync('ios/App/App/CapacitorView.swift', 'utf8');
const infoPlist = readFileSync('ios/App/App/Info.plist', 'utf8');
const pbxproj = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');
const capacitorConfigSource = readFileSync('capacitor.config.ts', 'utf8');
const iosGitignore = readFileSync('ios/.gitignore', 'utf8');
const generatedCapacitorConfig = 'ios/App/App/capacitor.config.json';

function plistString(key: string): string {
  const match = new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`).exec(infoPlist);
  return match?.[1] ?? '';
}

describe('plugin Vision del envase en iOS', () => {
  it('el plugin iOS usa Vision y el nombre MedicineBoxRecognizer', () => {
    expect(plugin).toContain('VNRecognizeTextRequest');
    expect(plugin).toContain('VNDetectBarcodesRequest');
    expect(plugin).toContain('.ean13');
    expect(plugin).toContain('.dataMatrix');
    expect(plugin).toContain('"ean_13"');
    expect(plugin).toContain('"data_matrix"');
    expect(plugin).toContain('"regionCropAttempted": false');
    expect(plugin).toContain('"regionCropDataMatrix": false');
    expect(plugin).toContain('jsName = "MedicineBoxRecognizer"');
  });

  it('rechaza con los textos y el tope que ya traduce el adaptador', () => {
    expect(plugin).toContain('12 * 1024 * 1024');
    expect(plugin).toContain('4096');
    expect(plugin).toContain('call.reject("Image too large")');
    expect(plugin).toContain('call.reject("Recognition already in progress")');
    expect(plugin).toContain('call.reject("Recognition cancelled")');
  });

  it('registra la instancia en el bridge y no en packageClassList', () => {
    expect(bridge).toContain('registerPluginInstance(MedicineBoxRecognizerPlugin())');
    expect(capacitorView).toContain('MedicineBoxBridgeViewController()');
    expect(pbxproj).toContain('MedicineBoxRecognizerPlugin.swift in Sources');
    expect(pbxproj).toContain('MedicineBoxBridgeViewController.swift in Sources');
    expect(capacitorConfigSource).not.toContain('MedicineBoxRecognizer');
    expect(capacitorConfigSource).not.toContain('packageClassList');
    expect(iosGitignore).toContain('capacitor.config.json');
    if (existsSync(generatedCapacitorConfig)) {
      expect(readFileSync(generatedCapacitorConfig, 'utf8')).not.toContain('MedicineBoxRecognizer');
    }
  });

  it('solo borra un fichero dentro de la caché temporal, nunca un directorio ni un original', () => {
    expect(plugin).toContain('!isDirectory.boolValue');
    expect(plugin).toContain('path.hasPrefix(root + "/")');
    expect(plugin).not.toContain('path == root ||');
  });

  it('detecta la cancelación de Vision con los símbolos que compila Xcode', () => {
    expect(plugin).toContain('nsError.domain == VNErrorDomain');
    expect(plugin).toContain('nsError.code == VNErrorCode.requestCancelled.rawValue');
    expect(plugin).not.toContain('VNError.errorDomain');
    expect(plugin).not.toContain('VNError.Code.requestCancelled');
  });

  it('Info.plist declara las tres claves de cámara con texto', () => {
    for (const key of [
      'NSCameraUsageDescription',
      'NSPhotoLibraryUsageDescription',
      'NSPhotoLibraryAddUsageDescription',
    ]) {
      const text = plistString(key);
      expect(text.length).toBeGreaterThan(0);
      expect(text).toMatch(/reconoc/);
    }
  });
});
