import type { HTMLAttributes, CSSProperties } from 'react';
import { PautaMark } from './PautaMark.js';
import { PautaWordmark } from './PautaWordmark.js';

export type PautaLogoVariant = 'horizontal' | 'compact' | 'mark' | 'stacked' | 'wordmark';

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
        <PautaMark className="h-full w-full object-contain" />
      </div>
    );
  }

  if (variant === 'wordmark') {
    return (
      <div className={rootClass} style={{ height }} {...props}>
        <PautaWordmark className="h-full w-auto object-contain" style={{ height }} />
      </div>
    );
  }

  if (variant === 'stacked') {
    const markSize = height * 0.56;
    const wordmarkHeight = height * 0.28;
    return (
      <div className={`${rootClass} flex-col gap-2`} style={{ height }} {...props}>
        <PautaMark className="object-contain" style={{ height: markSize, width: markSize }} aria-hidden />
        <PautaWordmark className="object-contain" style={{ height: wordmarkHeight }} />
      </div>
    );
  }

  const markRatio = variant === 'compact' ? 1 : 0.95;
  const markSize = height * markRatio;
  const wordmarkHeight = height * 0.5;
  const rowStyle: CSSProperties = { height, gap: variant === 'compact' ? 8 : 10 };

  return (
    <div className={`${rootClass} gap-2`} style={rowStyle} {...props}>
      <PautaMark className="flex-shrink-0 object-contain" style={{ height: markSize, width: markSize }} aria-hidden />
      <PautaWordmark className="flex-shrink-0 object-contain" style={{ height: wordmarkHeight }} />
    </div>
  );
}