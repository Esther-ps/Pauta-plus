import type { ImgHTMLAttributes } from 'react';
import { PAUTA_WORDMARK_SRC } from './pauta-brand-assets.js';

type PautaWordmarkProps = ImgHTMLAttributes<HTMLImageElement>;

/** Wordmark «pauta+» (`public/brand/pauta-wordmark.svg`). */
export function PautaWordmark({ alt = 'pauta+', ...props }: PautaWordmarkProps) {
  return <img src={PAUTA_WORDMARK_SRC} alt={alt} decoding="async" {...props} />;
}