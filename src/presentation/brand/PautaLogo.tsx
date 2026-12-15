import type { HTMLAttributes, CSSProperties } from 'react';
import { PautaMark } from './PautaMark.js';
import { PautaWordmark } from './PautaWordmark.js';
import {
  PAUTA_LOGO_HORIZONTAL_SRC,
  PAUTA_LOGO_STACKED_SRC,
} from './pauta-brand-assets.js';

/** Proporción del lockup horizontal (viewBox de `pauta-logo-horizontal.svg`). */
export const PAUTA_LOGO_HORIZONTAL_RATIO = 248 / 92;
export const PAUTA_LOGO_STACKED_RATIO = 180 / 200;

export type PautaLogoVariant = 'horizontal' | 'compact' | 'mark' | 'stacked' | 'wordmark';

export type PautaLogoProps = HTMLAttributes<HTMLDivElement> & {
  variant?: PautaLogoVariant;
  /** Altura en px; si omites, aplican clases por defecto del variant. */
  height?: number;
};

const headerLogoClass = 'h-[3.75rem] w-auto max-w-[min(100%,16.5rem)] sm:h-16';
const stackedLogoClass = 'h-40 w-auto sm:h-44';

export function PautaLogo({
  variant = 'horizontal',
  height,
  className = '',
  style,
  ...props
}: PautaLogoProps) {
  const rootClass = `inline-flex shrink-0 items-center ${className}`.trim();

  if (variant === 'mark') {
    const size = height ?? 48;
    return (
      <div className={rootClass} style={{ height: size, width: size, ...style }} {...props}>
        <PautaMark className="h-full w-full object-contain" />
      </div>
    );
  }

  if (variant === 'wordmark') {
    const wordmarkHeight = height ?? 36;
    return (
      <div className={rootClass} style={{ height: wordmarkHeight, ...style }} {...props}>
        <PautaWordmark className="h-full w-auto object-contain" style={{ height: wordmarkHeight }} />
      </div>
    );
  }

  if (variant === 'stacked') {
    const imgClass = height ? 'h-full w-full object-contain' : stackedLogoClass;
    const boxStyle: CSSProperties | undefined = height
      ? { height, width: height * PAUTA_LOGO_STACKED_RATIO, ...style }
      : style;

    return (
      <div className={rootClass} style={boxStyle} {...props}>
        <img src={PAUTA_LOGO_STACKED_SRC} alt="pauta+" className={imgClass} decoding="async" />
      </div>
    );
  }

  const imgClass = height ? 'h-full w-full object-contain object-left' : headerLogoClass;
  const boxStyle: CSSProperties | undefined = height
    ? { height, width: height * PAUTA_LOGO_HORIZONTAL_RATIO, ...style }
    : style;

  return (
    <div className={rootClass} style={boxStyle} {...props}>
      <img
        src={PAUTA_LOGO_HORIZONTAL_SRC}
        alt="pauta+"
        className={imgClass}
        decoding="async"
      />
    </div>
  );
}