import type { ReactNode } from 'react';

export type RowActionItem = Readonly<{
  id: string;
  label: string;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}>;

type RowActionsMenuProps = {
  items: readonly RowActionItem[];
  triggerLabel?: string;
};

export function RowActionsMenu({ items, triggerLabel = 'Acciones' }: RowActionsMenuProps) {
  return (
    <details className="dropdown dropdown-end">
      <summary
        className="btn btn-ghost btn-square min-h-12 min-w-12 rounded-[var(--radius-pauta)] border-0"
        aria-label={triggerLabel}
      >
        <MenuIcon />
      </summary>
      <ul className="dropdown-content menu z-30 mt-1 w-52 rounded-[var(--radius-pauta)] border border-base-content/10 bg-base-100 p-2 shadow-lg">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className={item.tone === 'danger' ? 'text-error' : ''}
              disabled={item.disabled}
              onClick={() => {
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

function MenuIcon(): ReactNode {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden className="text-base-content/70">
      <circle cx="5" cy="12" r="1.75" fill="currentColor" />
      <circle cx="12" cy="12" r="1.75" fill="currentColor" />
      <circle cx="19" cy="12" r="1.75" fill="currentColor" />
    </svg>
  );
}