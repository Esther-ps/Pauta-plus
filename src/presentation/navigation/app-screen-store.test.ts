import { describe, expect, it, beforeEach } from 'vitest';
import { useAppScreenStore } from './app-screen-store.js';

describe('useAppScreenStore', () => {
  beforeEach(() => {
    useAppScreenStore.setState({ screen: 'privacy', pendingVademecumNregistro: null, pendingProductDraft: null });
  });

  it('navega por pestañas principales', () => {
    const store = useAppScreenStore.getState();
    store.openToday();
    expect(useAppScreenStore.getState().screen).toBe('today');
    expect(store.activeTab()).toBe('today');

    store.openTab('medication');
    expect(useAppScreenStore.getState().screen).toBe('medication');
    expect(store.activeTab()).toBe('medication');

    store.openSchedules();
    expect(useAppScreenStore.getState().screen).toBe('schedules');
    expect(store.activeTab()).toBe('medication');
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