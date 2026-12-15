import type { AppTab } from '../navigation/app-screen-store.js';

export type BottomNavItem = {
  tab: AppTab;
  label: string;
  shortLabel: string;
};

export const BOTTOM_NAV_ITEMS: BottomNavItem[] = [
  { tab: 'today', label: 'Hoy', shortLabel: 'Hoy' },
  { tab: 'medication', label: 'Medicación', shortLabel: 'Medicación' },
  { tab: 'vademecum', label: 'Vademécum', shortLabel: 'Vademécum' },
  { tab: 'history', label: 'Historial', shortLabel: 'Historial' },
  { tab: 'settings', label: 'Ajustes', shortLabel: 'Ajustes' },
];