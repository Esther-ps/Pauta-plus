/// <reference lib="dom" />
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { productDraftFromMedicineBoxLabel } from '../../application/scan/medicine-box-label-view.js';
import { SCAN_MEDICINE_LABEL } from './product-content.js';
import { ProductsScreen } from './ProductsScreen.js';

const scanAndroidProps = {
  recognitionAvailable: true,
  onOpenPrivacyInfo: () => undefined,
  onCaptureMedicineBoxImage: vi.fn(async () => ({ cancelled: true as const })),
  onRecognizeMedicineBox: vi.fn(),
  onRecordScanTelemetry: vi.fn(),
  onDiscardMedicineBoxImage: vi.fn(async () => ({ ok: true as const, value: undefined })),
  onFindCimaMedicinesForLabel: vi.fn(),
  onTryRestoreMedicineBoxPreview: vi.fn(async () => null),
};

describe('ProductsScreen', () => {
  it('offers scan on android catalog and vademecum', () => {
    const html = renderToStaticMarkup(
      <ProductsScreen
        onBack={vi.fn()}
        onFindProducts={vi.fn(async () => ({ ok: true as const, value: [] }))}
        onRegisterProduct={vi.fn()}
        onEditProduct={vi.fn()}
        onDeactivateProduct={vi.fn()}
        onDeleteProduct={vi.fn()}
        scan={scanAndroidProps}
        onOpenVademecumWithNregistro={() => undefined}
      />,
    );

    expect(html).toContain(SCAN_MEDICINE_LABEL);
  });

  it('prefills manual medication fields without inventing empty ones', () => {
    const draft = productDraftFromMedicineBoxLabel({
      lines: ['solo concentracion'],
      commercialName: null,
      activeIngredient: null,
      concentration: '500 mg',
      presentation: null,
      nationalCode: null,
    });

    expect(draft).toEqual({
      name: '',
      productType: 'medication',
      presentation: '',
      concentration: '500 mg',
      notes: null,
    });
  });

  it('includes reviewed ingredient and national code in manual notes', () => {
    const draft = productDraftFromMedicineBoxLabel({
      lines: ['ASPIRINA', 'Principio activo: ACETILSALICILICO ACIDO', '712729'],
      commercialName: 'ASPIRINA',
      activeIngredient: 'ACETILSALICILICO ACIDO',
      concentration: '400 mg',
      presentation: 'Comprimidos',
      nationalCode: '712729',
    });

    expect(draft).toMatchObject({
      name: 'ASPIRINA',
      productType: 'medication',
      presentation: 'Comprimidos',
      concentration: '400 mg',
      notes: 'ACETILSALICILICO ACIDO · 712729',
    });
  });

  it('omits an unresolved national code from the manual register draft', () => {
    const label = {
      lines: ['MARCA'],
      commercialName: 'MARCA',
      activeIngredient: 'IBUPROFENO',
      concentration: '400 mg',
      presentation: '30 comprimidos',
      nationalCode: '111111',
    };
    const unresolved = productDraftFromMedicineBoxLabel(label, {
      nationalCodeResolutionRequired: true,
    });
    const resolved = productDraftFromMedicineBoxLabel(label, {
      nationalCodeResolutionRequired: false,
    });

    expect(unresolved.notes).toBe('IBUPROFENO');
    expect(unresolved.notes).not.toContain('111111');
    expect(resolved.notes).toBe('IBUPROFENO · 111111');
  });
});