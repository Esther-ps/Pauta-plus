import { useEffect } from 'react';
import {
  VISUAL_OPTIONS,
  type VisualOptionId,
  clearVisualOption,
  readVisualOptionFromLocation,
  setVisualOption,
} from './visual-options.js';

type VisualOptionPreviewBarProps = {
  onChange?: (id: VisualOptionId | null) => void;
};

export function VisualOptionPreviewBar({ onChange }: VisualOptionPreviewBarProps) {
  const active = readVisualOptionFromLocation();

  useEffect(() => {
    if (active) {
      setVisualOption(active);
    }
    return () => {
      if (active) {
        clearVisualOption();
      }
    };
  }, [active]);

  useEffect(() => {
    onChange?.(active);
  }, [active, onChange]);

  return (
    <div
      className="mb-4 rounded-[var(--radius-pauta)] border border-base-content/10 bg-base-100 p-3 pauta-stack-2"
      role="region"
      aria-label="Vista previa de opciones visuales"
    >
      <p className="pauta-text-support">
        Pase 4 · Elige una opción (solo esta pantalla hasta confirmar).
      </p>
      <div className="flex flex-col gap-2">
        {VISUAL_OPTIONS.map((option) => {
          const selected = active === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={`pauta-link-row w-full ${selected ? 'bg-base-content/5' : ''}`}
              onClick={() => {
                const next = selected ? null : option.id;
                if (next) {
                  setVisualOption(next);
                } else {
                  clearVisualOption();
                }
                const url = new URL(globalThis.location.href);
                if (next) {
                  url.searchParams.set('visual', next);
                } else {
                  url.searchParams.delete('visual');
                }
                globalThis.history.replaceState({}, '', url);
                onChange?.(next);
              }}
            >
              <span>
                <span className="pauta-text-name block">{option.title}</span>
                <span className="pauta-text-support block">{option.character}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}