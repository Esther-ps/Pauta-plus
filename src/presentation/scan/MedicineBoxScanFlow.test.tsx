/// <reference lib="dom" />
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SCAN_CIMA_RESULTS_HINT,
  SCAN_INTRO_LOCAL_PROCESSING,
  SCAN_INTRO_PURPOSE,
  SCAN_PRIVACY_LINK_LABEL,
  SCAN_UNAVAILABLE_NOTICE,
} from './scan-content.js';
import { MedicineBoxScanFlow, type MedicineBoxScanFlowProps } from './MedicineBoxScanFlow.js';

function baseProps(overrides: Partial<MedicineBoxScanFlowProps> = {}): MedicineBoxScanFlowProps {
  return {
    phase: 'intro',
    recognitionAvailable: true,
    previewUri: null,
    label: null,
    reviewFields: {
      commercialName: '',
      activeIngredient: '',
      concentration: '',
      presentation: '',
      nationalCode: '',
    },
    errorCode: null,
    cimaLoading: false,
    cimaResults: [],
    cimaHasMore: false,
    busy: false,
    nationalCodeResolutionRequired: false,
    nationalCodeConflict: false,
    nationalCodeAmbiguous: false,
    ocrNationalCode: null,
    barcodeNationalCode: null,
    barcodeNationalCodeCandidates: [],
    barcodeScanDiag: null,
    onClose: vi.fn(),
    onOpenPrivacyInfo: vi.fn(),
    onCaptureCamera: vi.fn(),
    onCaptureGallery: vi.fn(),
    onRetake: vi.fn(),
    onCancelCapture: vi.fn(),
    onConfirmPreview: vi.fn(),
    onReviewFieldChange: vi.fn(),
    onConfirmNationalCodeCandidate: vi.fn(),
    onSearchCima: vi.fn(),
    onManualRegister: vi.fn(),
    onBackToReview: vi.fn(),
    onSelectCimaResult: vi.fn(),
    onLoadMoreCima: vi.fn(),
    ...overrides,
  };
}

describe('MedicineBoxScanFlow', () => {
  it('offers scan on android catalog and vademecum', () => {
    const html = renderToStaticMarkup(<MedicineBoxScanFlow {...baseProps()} />);
    expect(html).toContain(SCAN_INTRO_PURPOSE);
    expect(html).toContain('Fotografiar envase');
    expect(html).toContain('Elegir de la galería');
  });

  it('explains the limitation when recognition is unavailable', () => {
    const html = renderToStaticMarkup(
      <MedicineBoxScanFlow {...baseProps({ recognitionAvailable: false })} />,
    );
    expect(html).toContain(SCAN_UNAVAILABLE_NOTICE);
    expect(html).not.toContain(SCAN_INTRO_PURPOSE);
  });

  it('shows national code candidates when resolution is required', () => {
    const html = renderToStaticMarkup(
      <MedicineBoxScanFlow
        {...baseProps({
          phase: 'review',
          label: {
            lines: [],
            commercialName: null,
            activeIngredient: null,
            concentration: null,
            presentation: null,
            nationalCode: '111111',
          },
          reviewFields: {
            commercialName: '',
            activeIngredient: '',
            concentration: '',
            presentation: '',
            nationalCode: '111111',
          },
          nationalCodeResolutionRequired: true,
          nationalCodeConflict: true,
          ocrNationalCode: '111111',
          barcodeNationalCode: '222222',
        })}
      />,
    );
    expect(html).toContain('111111');
    expect(html).toContain('222222');
  });

  it('shows purpose and privacy link before capture', () => {
    const html = renderToStaticMarkup(<MedicineBoxScanFlow {...baseProps()} />);
    expect(html).toContain(SCAN_INTRO_PURPOSE);
    expect(html).toContain(SCAN_INTRO_LOCAL_PROCESSING);
    expect(html).toContain(SCAN_PRIVACY_LINK_LABEL);
  });

  it('opens the existing confirm flow for a chosen nregistro without selecting a row', () => {
    const html = renderToStaticMarkup(
      <MedicineBoxScanFlow
        {...baseProps({
          phase: 'cima-results',
          label: {
            lines: ['ASPIRINA C'],
            commercialName: 'ASPIRINA C',
            activeIngredient: null,
            concentration: null,
            presentation: null,
            nationalCode: null,
          },
          reviewFields: {
            commercialName: 'ASPIRINA C',
            activeIngredient: '',
            concentration: '',
            presentation: '',
            nationalCode: '',
          },
          cimaResults: [
            { nregistro: '51347', commercialName: 'ASPIRINA C', dose: '400 mg', presentationHint: null },
          ],
        })}
      />,
    );

    expect(html).toContain(SCAN_CIMA_RESULTS_HINT);
    expect(html).not.toContain('aria-selected="true"');
    expect(html).not.toContain('selected');
  });
});