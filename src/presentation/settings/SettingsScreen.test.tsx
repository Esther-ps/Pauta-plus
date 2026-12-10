import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { SettingsScreen } from './SettingsScreen.js';
import { OPEN_PRIVACY_INFO_LABEL, WIPE_CONFIRM_MESSAGE } from './settings-content.js';

describe('SettingsScreen', () => {
  it('permite consultar la privacidad y enumera los datos que se borrarán', () => {
    const html = renderToStaticMarkup(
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
      />,
    );

    expect(html).toContain(OPEN_PRIVACY_INFO_LABEL);
    for (const category of ['productos', 'pautas', 'consentimiento']) {
      expect(html).toContain(category);
      expect(WIPE_CONFIRM_MESSAGE).toContain(category);
    }
  });
});
