import type { SVGProps } from 'react';
import { PAUTA_BRAND_COLORS } from './brand-colors.js';

type PautaWordmarkProps = SVGProps<SVGSVGElement> & {
  title?: string;
  /** Subrayado curvo menta (desactivado por defecto en la identidad minimalista). */
  showUnderline?: boolean;
};

/** Wordmark «pauta+»: «pauta» en verde hospital y «+» en verde positivo. */
export function PautaWordmark({ title = 'pauta+', showUnderline = false, ...props }: PautaWordmarkProps) {
  return (
    <svg viewBox="0 0 148 36" role="img" aria-label={title} {...props}>
      {title ? <title>{title}</title> : null}
      <text
        x="0"
        y="28"
        fontFamily="system-ui, 'Segoe UI', Roboto, sans-serif"
        fontSize="28"
        fontWeight="700"
        letterSpacing="-0.03em"
        fill={PAUTA_BRAND_COLORS.hospital}
      >
        pauta
        <tspan fill={PAUTA_BRAND_COLORS.positive} dx="1">+</tspan>
      </text>
      {showUnderline ? (
        <path
          d="M4 32c22 5 44 7 72 5 28-2 50-7 68-3"
          fill="none"
          stroke={PAUTA_BRAND_COLORS.mint}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  );
}