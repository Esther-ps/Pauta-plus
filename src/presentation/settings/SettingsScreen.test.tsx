import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ComponentProps } from 'react';
import { SettingsScreen } from './SettingsScreen.js';
import {
  OPEN_PRIVACY_INFO_LABEL,
  SETTINGS_SCAN_EVALUATION_IMAGE_HELP,
  SETTINGS_SCAN_EVALUATION_IMAGE_TOGGLE,
  SETTINGS_SCAN_TELEMETRY_HELP,
  SETTINGS_SCAN_TELEMETRY_TOGGLE,
  WIPE_CONFIRM_MESSAGE,
  WITHDRAW_CONSENT_LABEL,
} from './settings-content.js';

function renderSettings(
  reminders?: ComponentProps<typeof SettingsScreen>['reminders'],
  scanTelemetryGranted = false,
  scanEvaluationImage?: ComponentProps<typeof SettingsScreen>['scanEvaluationImage'],
) {
  return renderToStaticMarkup(
    <SettingsScreen
      onOpenPrivacyInfo={() => undefined}
      onWithdrawConsent={async () => ({
        ok: true,
        value: {
          granted: false,
          grantedAt: '2026-01-01T00:00:00.000Z',
          purposeVersion: 'privacy-v1',
          withdrawnAt: '2026-01-02T00:00:00.000Z',
        },
      })}
      onWipeLocalData={async () => ({ ok: true, value: null })}
      onBack={() => undefined}
      onConsentWithdrawn={() => undefined}
      onDataWiped={() => undefined}
      scanTelemetry={{
        granted: scanTelemetryGranted,
        onGrant: async () => ({
          ok: true,
          value: {
            granted: true,
            grantedAt: '2026-01-01T00:00:00.000Z',
            purposeKey: 'scan-telemetry-v2',
            withdrawnAt: null,
          },
        }),
        onWithdraw: async () => ({
          ok: true,
          value: {
            granted: false,
            grantedAt: '2026-01-01T00:00:00.000Z',
            purposeKey: 'scan-telemetry-v2',
            withdrawnAt: '2026-01-02T00:00:00.000Z',
          },
        }),
      }}
      scanEvaluationImage={scanEvaluationImage}
      reminders={reminders}
    />,
  );
}

describe('SettingsScreen', () => {
  it('permite consultar la privacidad y enumera los datos que se borrarán', () => {
    const html = renderSettings();

    expect(html).toContain(OPEN_PRIVACY_INFO_LABEL);
    for (const category of ['productos', 'pautas', 'consentimiento']) {
      expect(html).toContain(category);
      expect(WIPE_CONFIRM_MESSAGE).toContain(category);
    }
  });

  it('ofrece la solicitud explícita de permiso cuando Android permite solicitarlo', () => {
    const html = renderSettings({
      status: { ok: true, value: { availability: 'prompt' } },
      onRequest: async () => undefined,
    });

    expect(html).toMatch(/<button[^>]*>[^<]*Permitir notificaciones/);
  });

  it('informa del permiso desactivado y señala dónde activarlo', () => {
    const html = renderSettings({
      status: { ok: true, value: { availability: 'denied' } },
      onRequest: async () => undefined,
    });

    expect(html).toMatch(/notificaciones están desactivadas/i);
    expect(html).toContain('Ajustes de Android');
    expect(html).not.toContain('Permitir notificaciones');
  });

  it('explica la denegación de iOS sin la ruta de Android', () => {
    const html = renderSettings({
      status: { ok: true, value: { availability: 'denied' } },
      onRequest: async () => undefined,
      platform: 'ios',
    });

    expect(html).toMatch(/no queda ningún aviso/i);
    expect(html).toContain('Ajustes del iPhone');
    expect(html).not.toContain('Ajustes de Android');
  });

  it('explica el tope sin productos ni dosis', () => {
    const html = renderSettings({
      status: { ok: true, value: { availability: 'enabled', exact: true, limited: true } },
      onRequest: async () => undefined,
      platform: 'ios',
    });

    expect(html).toMatch(/se repiten en el iPhone/i);
    expect(html).toMatch(/cola de avisos sueltos está llena/i);
    expect(html).toMatch(/último aviso ya programado/i);
    expect(html).toContain(SETTINGS_SCAN_TELEMETRY_TOGGLE);
    expect(html).toContain(SETTINGS_SCAN_TELEMETRY_HELP);
    expect(html).not.toContain(SETTINGS_SCAN_EVALUATION_IMAGE_TOGGLE);
    expect(html).not.toContain('Android puede retrasar');
    expect(html).not.toMatch(/mg|dosis|comprimido/i);
  });

  it('dice que el navegador no programa avisos', () => {
    const html = renderSettings({
      status: { ok: true, value: { availability: 'unsupported' } },
      onRequest: async () => undefined,
      platform: 'web',
    });

    expect(html).toContain('El navegador no programa estos avisos.');
  });

  it('advierte del retraso posible exclusivamente si faltan las alarmas exactas', () => {
    const onRequest = async () => undefined;
    for (const exact of [true, false]) {
      const html = renderSettings({ status: { ok: true, value: { availability: 'enabled', exact } }, onRequest });
      expect(html).toMatch(/notificaciones permitidas/i);
      expect(html.includes('Android puede retrasar')).toBe(!exact);
    }
  });

  it('no muestra la herramienta de prueba de notificaciones', () => {
    const html = renderSettings({
      status: { ok: true, value: { availability: 'prompt' } },
      onRequest: async () => undefined,
    });

    expect(html).not.toContain('Herramientas técnicas');
    expect(html).not.toContain('notificación de prueba');
    expect(html).toMatch(/Permitir notificaciones/);
  });

  it('permite retirar la telemetría sin retirar el consentimiento local', () => {
    const off = renderSettings();
    expect(off).toContain(SETTINGS_SCAN_TELEMETRY_TOGGLE);
    expect(off).toContain(SETTINGS_SCAN_TELEMETRY_HELP);
    expect(off).toContain('PostHog');
    expect(off).toContain(WITHDRAW_CONSENT_LABEL);
    expect(off).not.toMatch(/<input[^>]*checked/);
    for (const jargon of ['VITE_', 'attemptId', 'JPEG', 'data URL', 'build']) {
      expect(off).not.toContain(jargon);
    }

    const on = renderSettings(undefined, true);
    expect(on).toContain(WITHDRAW_CONSENT_LABEL);
    expect(on).toMatch(/<input[^>]*checked/);
  });

  it('en iOS muestra las estadísticas del escaneo y oculta las fotos de prueba', () => {
    const html = renderSettings(
      {
        status: { ok: true, value: { availability: 'enabled', exact: true } },
        onRequest: async () => undefined,
        platform: 'ios',
      },
      false,
      {
        granted: true,
        onGrant: async () => ({
          ok: true,
          value: {
            granted: true,
            grantedAt: '2026-01-01T00:00:00.000Z',
            purposeKey: 'scan-evaluation-image-v1',
            withdrawnAt: null,
          },
        }),
        onWithdraw: async () => ({
          ok: true,
          value: {
            granted: false,
            grantedAt: '2026-01-01T00:00:00.000Z',
            purposeKey: 'scan-evaluation-image-v1',
            withdrawnAt: '2026-01-02T00:00:00.000Z',
          },
        }),
      },
    );

    expect(html).toContain(SETTINGS_SCAN_TELEMETRY_TOGGLE);
    expect(html).toContain('desde Android y desde iOS');
    expect(html).toContain('PostHog');
    expect(html).toContain('Unión Europea');
    expect(html).not.toMatch(/<input[^>]*checked/);
    expect(html).not.toContain(SETTINGS_SCAN_EVALUATION_IMAGE_TOGGLE);
    expect(html).not.toContain(SETTINGS_SCAN_EVALUATION_IMAGE_HELP);
  });

  it('oculta las fotos de evaluación si el build no está habilitado', () => {
    const html = renderSettings();
    expect(html).not.toContain(SETTINGS_SCAN_EVALUATION_IMAGE_TOGGLE);
    expect(html).not.toContain(SETTINGS_SCAN_EVALUATION_IMAGE_HELP);
  });

  it('muestra las fotos de evaluación solo cuando el build las habilita', () => {
    const html = renderSettings(undefined, false, {
      granted: false,
      onGrant: async () => ({
        ok: true,
        value: {
          granted: true,
          grantedAt: '2026-01-01T00:00:00.000Z',
          purposeKey: 'scan-evaluation-image-v1',
          withdrawnAt: null,
        },
      }),
      onWithdraw: async () => ({
        ok: true,
        value: {
          granted: false,
          grantedAt: '2026-01-01T00:00:00.000Z',
          purposeKey: 'scan-evaluation-image-v1',
          withdrawnAt: '2026-01-02T00:00:00.000Z',
        },
      }),
    });

    expect(html).toContain(SETTINGS_SCAN_EVALUATION_IMAGE_TOGGLE);
    expect(html).toContain(SETTINGS_SCAN_EVALUATION_IMAGE_HELP);
    expect(html).toContain('PostHog');
    expect(html).toMatch(/datos personales/i);
    for (const jargon of ['VITE_', 'attemptId', 'JPEG', 'data URL']) {
      expect(html).not.toContain(jargon);
    }
  });
});
