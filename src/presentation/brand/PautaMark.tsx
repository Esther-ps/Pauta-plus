import type { SVGProps } from 'react';
import { PAUTA_BRAND_COLORS } from './brand-colors.js';

type PautaMarkProps = SVGProps<SVGSVGElement> & {
  title?: string;
};

/** Isotipo: calendario, check, pastillas y arco menta (colores planos). */
export function PautaMark({ title = 'pauta+', ...props }: PautaMarkProps) {
  return (
    <svg viewBox="0 0 96 96" role="img" aria-label={title} {...props}>
      {title ? <title>{title}</title> : null}
      <path
        d="M12 44c8-18 28-28 48-26 6 1 12 3 17 7-8 2-14 6-19 12-11 12-28 18-46 17z"
        fill={PAUTA_BRAND_COLORS.mint}
      />
      <rect x="20" y="30" width="56" height="52" rx="10" fill={PAUTA_BRAND_COLORS.hospital} />
      <rect x="20" y="30" width="56" height="14" rx="10" fill={PAUTA_BRAND_COLORS.deep} />
      <rect x="28" y="26" width="8" height="10" rx="2" fill={PAUTA_BRAND_COLORS.deep} />
      <rect x="60" y="26" width="8" height="10" rx="2" fill={PAUTA_BRAND_COLORS.deep} />
      <circle cx="48" cy="52" r="11" fill={PAUTA_BRAND_COLORS.deep} />
      <path
        d="M42 52l4.5 4.5L56 43"
        fill="none"
        stroke={PAUTA_BRAND_COLORS.positive}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="32" cy="72" rx="9" ry="5" fill={PAUTA_BRAND_COLORS.white} />
      <ellipse cx="32" cy="72" rx="9" ry="5" fill="none" stroke={PAUTA_BRAND_COLORS.hospital} strokeWidth="2" />
      <rect x="24" y="69" width="16" height="6" rx="3" fill={PAUTA_BRAND_COLORS.positive} opacity="0.35" />
      <circle cx="42" cy="74" r="5" fill={PAUTA_BRAND_COLORS.white} stroke={PAUTA_BRAND_COLORS.mint} strokeWidth="2" />
    </svg>
  );
}