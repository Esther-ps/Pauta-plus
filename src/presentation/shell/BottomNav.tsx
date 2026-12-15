import { BOTTOM_NAV_ITEMS } from './bottom-nav-content.js';
import type { AppTab } from '../navigation/app-screen-store.js';

type BottomNavProps = {
  active: AppTab;
  onSelect: (tab: AppTab) => void;
};

export function BottomNav({ active, onSelect }: BottomNavProps) {
  return (
    <nav
      className="z-10 shrink-0 border-t border-base-content/10 bg-base-100 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1"
      aria-label="Secciones principales"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-5 gap-0 px-[max(0px,env(safe-area-inset-left))] pr-[max(0px,env(safe-area-inset-right))]">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const selected = item.tab === active;
          return (
            <li key={item.tab}>
              <button
                type="button"
                className={`btn btn-ghost btn-sm flex h-auto min-h-12 w-full flex-col gap-0.5 rounded-none px-0 pauta-text-nav ${
                  selected ? 'text-primary font-medium' : 'text-base-content/70 font-normal'
                }`}
                aria-current={selected ? 'page' : undefined}
                onClick={() => onSelect(item.tab)}
              >
                <NavGlyph tab={item.tab} active={selected} />
                <span className="max-w-full px-0.5 text-center leading-tight whitespace-normal">{item.shortLabel}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function NavGlyph({ tab, active }: { tab: AppTab; active: boolean }) {
  const stroke = active ? 'currentColor' : 'currentColor';
  const common = { fill: 'none', stroke, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className={active ? 'text-primary' : 'text-base-content/60'}>
      {tab === 'today' ? (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" {...common} />
          <path d="M8 3v4M16 3v4M3 10h18" {...common} />
          <path d="M9 15l2 2 4-4" {...common} />
        </>
      ) : null}
      {tab === 'medication' ? (
        <>
          <path d="M7 12h10" {...common} />
          <rect x="5" y="9" width="6" height="6" rx="3" {...common} />
          <rect x="13" y="9" width="6" height="6" rx="3" {...common} />
        </>
      ) : null}
      {tab === 'vademecum' ? (
        <>
          <circle cx="11" cy="11" r="7" {...common} />
          <path d="M20 20l-3-3" {...common} />
        </>
      ) : null}
      {tab === 'history' ? (
        <>
          <path d="M4 19h16" {...common} />
          <path d="M7 16V8M12 16V5M17 16v-6" {...common} />
        </>
      ) : null}
      {tab === 'settings' ? (
        <>
          <circle cx="12" cy="12" r="3" {...common} />
          <path
            d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
            {...common}
          />
        </>
      ) : null}
    </svg>
  );
}