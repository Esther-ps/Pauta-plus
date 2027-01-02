import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrivacyConsentScreen } from './PrivacyConsentScreen.js';
import {
  PRIVACY_BACK_TO_SETTINGS_LABEL,
  PRIVACY_CONSENT_LABEL,
  PRIVACY_INTAKES,
  PRIVACY_INTRO,
  PRIVACY_OPEN_SETTINGS_LABEL,
  PRIVACY_PURPOSE_VERSION,
  PRIVACY_RIGHTS,
  PRIVACY_SCAN_TELEMETRY_BODY,
  PRIVACY_SCAN_TELEMETRY_TOGGLE,
} from './privacy-content.js';

const scanTelemetry = {
  granted: false,
  onGrant: async () => ({
    ok: true as const,
    value: {
      granted: true,
      grantedAt: '2026-01-01T00:00:00.000Z',
      purposeKey: 'scan-telemetry-v2',
      withdrawnAt: null,
    },
  }),
  onWithdraw: async () => ({
    ok: true as const,
    value: {
      granted: false,
      grantedAt: '2026-01-01T00:00:00.000Z',
      purposeKey: 'scan-telemetry-v2',
      withdrawnAt: '2026-01-02T00:00:00.000Z',
    },
  }),
};

describe('PrivacyConsentScreen', () => {
  it('muestra finalidad local y acción de consentimiento', () => {
    const html = renderToStaticMarkup(
      <PrivacyConsentScreen
        onGrantConsent={async () => ({
          ok: true,
          value: {
            granted: true,
            grantedAt: '2026-01-01T00:00:00.000Z',
            purposeVersion: PRIVACY_PURPOSE_VERSION,
            withdrawnAt: null,
          },
        })}
        onConsentGranted={() => undefined}
        onOpenSettings={() => undefined}
        scanTelemetry={scanTelemetry}
      />,
    );

    expect(html).toContain(PRIVACY_INTRO);
    expect(html).toContain(PRIVACY_INTAKES);
    expect(html).toContain(PRIVACY_CONSENT_LABEL);
    expect(html).toContain(PRIVACY_OPEN_SETTINGS_LABEL);
  });

  it('muestra la finalidad, el almacenamiento local y los derechos con regreso a Ajustes', () => {
    const html = renderToStaticMarkup(
      <PrivacyConsentScreen mode="info" onBack={() => undefined} scanTelemetry={scanTelemetry} />,
    );

    expect(html).toContain(PRIVACY_INTRO);
    expect(html).toContain(PRIVACY_INTAKES);
    expect(html).toContain(PRIVACY_RIGHTS);
    expect(html).toContain(PRIVACY_BACK_TO_SETTINGS_LABEL);
    expect(html).not.toContain(PRIVACY_CONSENT_LABEL);
  });

  it('muestra la telemetría apagada y separada del consentimiento local', () => {
    const html = renderToStaticMarkup(
      <PrivacyConsentScreen
        onGrantConsent={async () => ({
          ok: true,
          value: {
            granted: true,
            grantedAt: '2026-01-01T00:00:00.000Z',
            purposeVersion: PRIVACY_PURPOSE_VERSION,
            withdrawnAt: null,
          },
        })}
        onConsentGranted={() => undefined}
        onOpenSettings={() => undefined}
        scanTelemetry={scanTelemetry}
      />,
    );

    expect(html).toContain(PRIVACY_SCAN_TELEMETRY_BODY);
    expect(PRIVACY_SCAN_TELEMETRY_BODY).toContain('desde Android y desde iOS');
    expect(PRIVACY_SCAN_TELEMETRY_BODY).toContain('PostHog');
    expect(PRIVACY_SCAN_TELEMETRY_BODY).toContain('Unión Europea');
    expect(PRIVACY_SCAN_TELEMETRY_BODY).toContain('Ajustes');
    expect(html).toContain(PRIVACY_SCAN_TELEMETRY_TOGGLE);
    expect(html).toContain(PRIVACY_CONSENT_LABEL);
    expect(html).toContain('type="checkbox"');
    expect(html).not.toMatch(/<input[^>]*checked/);
  });
});
