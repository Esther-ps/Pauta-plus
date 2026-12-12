import type { SVGProps } from 'react';
import { PAUTA_BRAND_COLORS } from './brand-colors.js';

export type PautaMarkSurface = 'primary' | 'soft';

type PautaMarkProps = SVGProps<SVGSVGElement> & {
  title?: string;
  /** `primary`: fondo verde hospital; `soft`: fondo menta (versión sobre claro). */
  surface?: PautaMarkSurface;
};

/** Isotipo app: «p» y «+» en tile redondeado (colores planos). */
export function PautaMark({ title = 'pauta+', surface = 'primary', ...props }: PautaMarkProps) {
  const tileFill = surface === 'primary' ? PAUTA_BRAND_COLORS.hospital : PAUTA_BRAND_COLORS.mint;
  const pFill = surface === 'primary' ? PAUTA_BRAND_COLORS.white : PAUTA_BRAND_COLORS.hospital;

  return (
    <svg viewBox="0 0 108 108" role="img" aria-label={title} {...props}>
      {title ? <title>{title}</title> : null}
      <path
        fill={tileFill}
        d="M26,26h56a10,10 0 0 1 10 10v36a10,10 0 0 1-10 10H26a10,10 0 0 1-10-10V36a10,10 0 0 1 10-10z"
      />
      <path fill={pFill} d="M40,38h9v32h-9z" />
      <path
        fill={pFill}
        d="M49,50h11c8,0 13,4 13,10c0,8-6,13-15,13-9,0-14-6-14-12h9c0,3 2,5 6,5 3,0 5-2 5-5 0-4-3-6-7-6h-8z"
      />
      <path fill={PAUTA_BRAND_COLORS.positive} d="M68,46h8v10h10v8h-10v10h-8v-10H58v-8h10z" />
    </svg>
  );
}