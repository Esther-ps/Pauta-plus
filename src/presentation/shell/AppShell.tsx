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
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-base-200">
      {header ? <div className="shrink-0">{header}</div> : null}
      <div id="app-shell-main" className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain pb-2">
        {children}
      </div>
      <BottomNav active={activeTab} onSelect={onSelectTab} />
    </div>
  );
}