import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrivacyConsentScreen } from './PrivacyConsentScreen.js';
import {
  PRIVACY_BACK_TO_SETTINGS_LABEL,
  PRIVACY_CONSENT_LABEL,
  PRIVACY_INTRO,
  PRIVACY_RIGHTS,
} from './privacy-content.js';

describe('PrivacyConsentScreen', () => {
  it('muestra finalidad local y acción de consentimiento', () => {
    const html = renderToStaticMarkup(
      <PrivacyConsentScreen
        onGrantConsent={async () => ({
          ok: true,
          value: {
            granted: true,
            grantedAt: '2026-01-01T00:00:00.000Z',
            purposeVersion: 'privacy-v1',
            withdrawnAt: null,
          },
        })}
        onConsentGranted={() => undefined}
      />,
    );

    expect(html).toContain(PRIVACY_INTRO);
    expect(html).toContain(PRIVACY_CONSENT_LABEL);
  });

  it('muestra la finalidad, el almacenamiento local y los derechos con regreso a Ajustes', () => {
    const html = renderToStaticMarkup(
      <PrivacyConsentScreen mode="info" onBack={() => undefined} />,
    );

    expect(html).toContain(PRIVACY_INTRO);
    expect(html).toContain(PRIVACY_RIGHTS);
    expect(html).toContain(PRIVACY_BACK_TO_SETTINGS_LABEL);
    expect(html).not.toContain(PRIVACY_CONSENT_LABEL);
  });
});
