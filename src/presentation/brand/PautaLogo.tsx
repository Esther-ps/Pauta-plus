import type { HTMLAttributes } from 'react';
import { PautaMark } from './PautaMark.js';
import { PautaWordmark } from './PautaWordmark.js';

export type PautaLogoVariant = 'horizontal' | 'compact' | 'mark' | 'stacked';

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

  if (variant === 'stacked') {
    const markSize = height * 0.52;
    const wordmarkHeight = height * 0.32;
    return (
      <div className={`${rootClass} flex-col gap-2`} style={{ height }} {...props}>
        <PautaMark className="flex-shrink-0" style={{ height: markSize, width: markSize }} aria-hidden />
        <PautaWordmark className="w-auto flex-shrink-0" style={{ height: wordmarkHeight }} />
      </div>
    );
  }

  return (
    <div className={rootClass} style={{ height }} {...props}>
      <PautaWordmark className="h-full w-auto" style={{ height }} />
    </div>
  );
}