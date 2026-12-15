import type { ImgHTMLAttributes } from 'react';
import { PAUTA_MARK_SRC } from './pauta-brand-assets.js';

type PautaMarkProps = ImgHTMLAttributes<HTMLImageElement>;

/** Isotipo Azul noche: tile #0B1733, «p» blanca y «+» #E8A317 (`public/brand/pauta-mark.svg`). */
export function PautaMark({ alt = 'pauta+', ...props }: PautaMarkProps) {
  return <img src={PAUTA_MARK_SRC} alt={alt} decoding="async" {...props} />;
}