import { describe, expect, it, beforeEach } from 'vitest';
import { useAppScreenStore } from './app-screen-store.js';

describe('useAppScreenStore', () => {
  beforeEach(() => {
    useAppScreenStore.setState({ screen: 'privacy' });
  });

  it('pasa a productos y vuelve al inicio', () => {
    const store = useAppScreenStore.getState();
    store.openHome();
    expect(useAppScreenStore.getState().screen).toBe('home');

    store.openProducts();
    expect(useAppScreenStore.getState().screen).toBe('products');

    store.openHome();
    expect(useAppScreenStore.getState().screen).toBe('home');
  });

  it('abre ajustes y privacidad', () => {
    const store = useAppScreenStore.getState();
    store.openSettings();
    expect(useAppScreenStore.getState().screen).toBe('settings');
    store.openPrivacy();
    expect(useAppScreenStore.getState().screen).toBe('privacy');
  });

  it('permite volver desde la consulta de privacidad a ajustes', () => {
    const store = useAppScreenStore.getState();
    store.openSettings();
    store.openPrivacyInfo();
    expect(useAppScreenStore.getState().screen).toBe('privacy-info');

    store.openSettings();
    expect(useAppScreenStore.getState().screen).toBe('settings');
  });
});
