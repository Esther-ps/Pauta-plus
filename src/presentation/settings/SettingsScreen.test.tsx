import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ComponentProps } from 'react';
import { SettingsScreen } from './SettingsScreen.js';
import { OPEN_PRIVACY_INFO_LABEL, WIPE_CONFIRM_MESSAGE } from './settings-content.js';

function renderSettings(reminders?: ComponentProps<typeof SettingsScreen>['reminders']) {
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

  it('advierte del retraso posible exclusivamente si faltan las alarmas exactas', () => {
    const onRequest = async () => undefined;
    for (const exact of [true, false]) {
      const html = renderSettings({ status: { ok: true, value: { availability: 'enabled', exact } }, onRequest });
      expect(html).toMatch(/notificaciones permitidas/i);
      expect(html.includes('Android puede retrasar')).toBe(!exact);
    }
  });
});
