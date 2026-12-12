import type { HTMLAttributes } from 'react';
import { PautaMark } from './PautaMark.js';
import { PautaWordmark } from './PautaWordmark.js';

export type PautaLogoVariant = 'horizontal' | 'compact' | 'mark';

export type PautaLogoProps = HTMLAttributes<HTMLDivElement> & {
  variant?: PautaLogoVariant;
  /** Altura aproximada del bloque en píxeles (solo escala visual). */
  height?: number;
};

export function PautaLogo({ variant = 'horizontal', height = 40, className = '', ...props }: PautaLogoProps) {
  const rootClass = `inline-flex items-center ${className}`.trim();

  if (variant === 'mark') {
    return (
      <div className={rootClass} style={{ height, width: height }} {...props}>
        <PautaMark className="h-full w-full" />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={rootClass} style={{ height }} {...props}>
        <PautaWordmark className="h-full w-auto" style={{ height }} />
      </div>
    );
  }

  return (
    <div className={`${rootClass} gap-2`} style={{ height }} {...props}>
      <PautaMark className="h-full w-auto flex-shrink-0" style={{ height }} aria-hidden />
      <PautaWordmark className="h-[0.85em] w-auto self-end pb-0.5" style={{ height: height * 0.55 }} />
    </div>
  );
}