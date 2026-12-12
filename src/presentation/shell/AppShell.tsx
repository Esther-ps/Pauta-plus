import type { ReactNode } from 'react';
import { BottomNav } from './BottomNav.js';
import type { AppTab } from '../navigation/app-screen-store.js';

type AppShellProps = {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  header?: ReactNode;
  children: ReactNode;
};

export function AppShell({ activeTab, onSelectTab, header, children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-base-200">
      {header}
      <div className="flex-1 overflow-y-auto overflow-x-hidden pb-2">{children}</div>
      <BottomNav active={activeTab} onSelect={onSelectTab} />
    </div>
  );
}