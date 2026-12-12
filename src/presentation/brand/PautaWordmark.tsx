import type { SVGProps } from 'react';
import { PAUTA_BRAND_COLORS } from './brand-colors.js';

type PautaWordmarkProps = SVGProps<SVGSVGElement> & {
  title?: string;
  showUnderline?: boolean;
};

/** Wordmark «pauta+» con subrayado curvo menta. */
export function PautaWordmark({ title = 'pauta+', showUnderline = true, ...props }: PautaWordmarkProps) {
  return (
    <svg viewBox="0 0 168 40" role="img" aria-label={title} {...props}>
      {title ? <title>{title}</title> : null}
      <text
        x="0"
        y="28"
        fontFamily="system-ui, 'Segoe UI', Roboto, sans-serif"
        fontSize="28"
        fontWeight="700"
        letterSpacing="-0.02em"
        fill={PAUTA_BRAND_COLORS.ink}
      >
        pauta
        <tspan fill={PAUTA_BRAND_COLORS.positive}>+</tspan>
      </text>
      {showUnderline ? (
        <path
          d="M4 34c20 6 40 8 72 6 28-2 52-8 84-4"
          fill="none"
          stroke={PAUTA_BRAND_COLORS.mint}
          strokeWidth="4"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  );
}