import type { AppTab } from '../navigation/app-screen-store.js';

export type BottomNavItem = {
  tab: AppTab;
  label: string;
  shortLabel: string;
};

export const BOTTOM_NAV_ITEMS: BottomNavItem[] = [
  { tab: 'today', label: 'Hoy', shortLabel: 'Hoy' },
  { tab: 'medication', label: 'Medicación', shortLabel: 'Med.' },
  { tab: 'vademecum', label: 'Vademécum', shortLabel: 'Vad.' },
  { tab: 'history', label: 'Historial', shortLabel: 'Hist.' },
  { tab: 'settings', label: 'Ajustes', shortLabel: 'Aj.' },
];