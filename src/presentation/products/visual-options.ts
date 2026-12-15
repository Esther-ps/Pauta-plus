export type VisualOptionId = 'atlas' | 'ledger' | 'harbor';

export type VisualOption = Readonly<{
  id: VisualOptionId;
  title: string;
  character: string;
}>;

export const VISUAL_OPTIONS: readonly VisualOption[] = [
  {
    id: 'atlas',
    title: 'Atlas',
    character: 'Títulos alineados a la izquierda con mucho aire y acento índigo solo en acciones.',
  },
  {
    id: 'ledger',
    title: 'Ledger',
    character: 'Filas separadas por líneas finas y bloque de acento ocre en la barra inferior fija.',
  },
  {
    id: 'harbor',
    title: 'Harbor',
    character: 'Cabecera de pantalla con franja superior en color profundo y contenido en blanco debajo.',
  },
];

export function readVisualOptionFromLocation(): VisualOptionId | null {
  const href = globalThis.location?.href;
  if (!href) {
    return null;
  }
  const value = new URL(href).searchParams.get('visual');
  if (value === 'atlas' || value === 'ledger' || value === 'harbor') {
    return value;
  }
  return null;
}

export function setVisualOption(id: VisualOptionId): void {
  document.documentElement.dataset.pautaVisual = id;
}

export function clearVisualOption(): void {
  delete document.documentElement.dataset.pautaVisual;
}