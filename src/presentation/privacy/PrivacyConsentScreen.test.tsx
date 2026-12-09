import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrivacyConsentScreen } from './PrivacyConsentScreen.js';
import { PRIVACY_CONSENT_LABEL, PRIVACY_INTRO } from './privacy-content.js';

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
});