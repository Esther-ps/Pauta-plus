type PanelCloseButtonProps = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
};

export function PanelCloseButton({ label, onClick, disabled }: PanelCloseButtonProps) {
  return (
    <button
      type="button"
      className="pauta-btn-ghost -ml-2 min-h-12 gap-2 px-2"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden className="text-base-content">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          d="M6 6l12 12M18 6L6 18"
        />
      </svg>
    </button>
  );
}