import type { HTMLAttributes } from 'react';
import { PautaMark } from './PautaMark.js';
import { PautaWordmark } from './PautaWordmark.js';
import {
  PAUTA_LOGO_HORIZONTAL_SRC,
  PAUTA_LOGO_STACKED_SRC,
} from './pauta-brand-assets.js';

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
    const width = height * (180 / 200);
    return (
      <div className={rootClass} style={{ height, width }} {...props}>
        <img
          src={PAUTA_LOGO_STACKED_SRC}
          alt="pauta+"
          className="h-full w-full object-contain"
          decoding="async"
        />
      </div>
    );
  }

  const width = height * (262 / 108);
  return (
    <div className={rootClass} style={{ height, width }} {...props}>
      <img
        src={PAUTA_LOGO_HORIZONTAL_SRC}
        alt="pauta+"
        className="h-full w-full object-contain"
        decoding="async"
      />
    </div>
  );
}