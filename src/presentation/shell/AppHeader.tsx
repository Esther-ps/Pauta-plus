import type { ReactNode } from 'react';
import { PautaLogo } from '../brand/PautaLogo.js';

type AppHeaderProps = {
  title?: string;
  subtitle?: string;
  trailing?: ReactNode;
  compactLogo?: boolean;
};

export function AppHeader({ title, subtitle, trailing, compactLogo = false }: AppHeaderProps) {
  return (
    <header className="border-b border-base-300 bg-base-100 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <PautaLogo variant={compactLogo ? 'compact' : 'horizontal'} height={compactLogo ? 32 : 36} />
          {title ? (
            <div>
              <h1 className="text-lg font-bold text-base-content">{title}</h1>
              {subtitle ? <p className="text-sm text-base-content/75">{subtitle}</p> : null}
            </div>
          ) : null}
        </div>
        {trailing ? <div className="flex shrink-0 items-center gap-2">{trailing}</div> : null}
      </div>
    </header>
  );
}