/// <reference lib="dom" />
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CimaMedicineDetail } from '../../application/cima/preview-cima-product-draft.js';
import { VademecumScreen } from './VademecumScreen.js';
import { VademecumDetailPanel } from './VademecumDetailPanel.js';
import { VademecumSearchFeedback } from './VademecumSearchFeedback.js';
import {
  CIMA_ATTRIBUTION_TITLE,
  CIMA_DISCLAIMER,
  DOC_TYPE_LEAFLET_LABEL,
  DOC_TYPE_TECHNICAL_LABEL,
  EMPTY_RESULTS_LABEL,
  SEARCH_LOADING_LABEL,
  VADEMECUM_TITLE,
} from './vademecum-content.js';
import { OPEN_VADEMECUM_LABEL } from '../home/home-content.js';
import { HomeScreen } from '../home/HomeScreen.js';
import { SCAN_MEDICINE_LABEL } from '../scan/scan-content.js';

const detailStub: CimaMedicineDetail = {
  nregistro: '51347',
  commercialName: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES',
  activeIngredients: [{ name: 'ACETILSALICILICO ACIDO', amount: '400', unit: 'mg' }],
  activeIngredientsText: 'ACETILSALICILICO ACIDO',
  dose: '400/240 mg/mg',
  pharmaceuticalForm: 'COMPRIMIDO EFERVESCENTE',
  simplifiedPharmaceuticalForm: 'COMPRIMIDO EFERVESCENTE',
  administrationRoutes: ['VÍA ORAL'],
  presentations: [
    {
      nationalCode: '712729',
      name: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES , 10 comprimidos',
      marketed: true,
    },
  ],
  prescriptionConditions: 'Sin Receta',
  holderLaboratory: 'Bayer Hispania S.L.',
  documents: [
    {
      type: 1,
      url: 'https://cima.aemps.es/cima/pdfs/ft/51347/FT_51347.pdf',
      htmlUrl: 'https://cima.aemsp.es/ficha',
    },
    {
      type: 2,
      url: 'https://cima.aemps.es/cima/pdfs/p/51347/P_51347.pdf',
      htmlUrl: 'https://cima.aemsp.es/prospecto',
    },
  ],
  photos: [],
};

const noopAction = async () => ({ ok: true as const, value: { id: 1 } });

const scanUnavailableProps = {
  recognitionAvailable: false,
  onOpenPrivacyInfo: () => undefined,
  onCaptureMedicineBoxImage: vi.fn(async () => ({ cancelled: true as const })),
  onRecognizeMedicineBox: vi.fn(),
  onRecordScanTelemetry: vi.fn(),
  onDiscardMedicineBoxImage: vi.fn(async () => ({ ok: true as const, value: undefined })),
  onFindCimaMedicinesForLabel: vi.fn(),
  onTryRestoreMedicineBoxPreview: vi.fn(async () => null),
};

const scanNavigationNoops = {
  onOpenProductsWithDraft: () => undefined,
};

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

describe('VademecumScreen', () => {
  it('offers scan on android catalog and vademecum', () => {
    const html = renderToStaticMarkup(
      <VademecumScreen
        onBack={vi.fn()}
        onFindCimaMedicines={vi.fn(async () => ({
          ok: true as const,
          value: { items: [], page: 1, pageSize: 200, totalRows: 0 },
        }))}
        onFindCimaMedicine={vi.fn()}
        onRegisterProductFromCima={vi.fn()}
        scan={scanAndroidProps}
        onOpenProductsWithDraft={() => undefined}
      />,
    );

    expect(html).toContain(SCAN_MEDICINE_LABEL);
  });

  it('muestra el título, el aviso de conexión y el formulario de búsqueda', () => {
    const html = renderToStaticMarkup(
      <VademecumScreen
        onBack={vi.fn()}
        onFindCimaMedicines={vi.fn(async () => ({
          ok: true as const,
          value: { items: [], page: 1, pageSize: 200, totalRows: 0 },
        }))}
        onFindCimaMedicine={vi.fn()}
        onRegisterProductFromCima={vi.fn()}
        scan={scanUnavailableProps}
        {...scanNavigationNoops}
      />,
    );

    expect(html).toContain(VADEMECUM_TITLE);
    expect(html).toContain('requiere conexión a internet');
    expect(html).toContain('Buscar en CIMA-AEMPS');
    expect(html).toContain('Nombre comercial');
  });
});

describe('VademecumSearchFeedback', () => {
  it('representa los estados de carga, vacío y error', () => {
    const loading = renderToStaticMarkup(
      <VademecumSearchFeedback loading empty={false} errorCode={null} />,
    );
    expect(loading).toContain(SEARCH_LOADING_LABEL);

    const empty = renderToStaticMarkup(
      <VademecumSearchFeedback loading={false} empty errorCode={null} />,
    );
    expect(empty).toContain(EMPTY_RESULTS_LABEL);

    const error = renderToStaticMarkup(
      <VademecumSearchFeedback loading={false} empty={false} errorCode="cima.unavailable" />,
    );
    expect(error).toContain('CIMA-AEMPS no está disponible');
  });
});

describe('VademecumDetailPanel', () => {
  it('muestra la atribución CIMA-AEMPS y los enlaces documentales', () => {
    const html = renderToStaticMarkup(
      <VademecumDetailPanel
        detail={detailStub}
        loading={false}
        errorCode={null}
        actionDisabled={false}
        onBack={vi.fn()}
        onAddToCatalog={vi.fn()}
      />,
    );

    expect(html).toContain(CIMA_ATTRIBUTION_TITLE);
    expect(html).toContain(CIMA_DISCLAIMER);
    expect(html).toContain(DOC_TYPE_TECHNICAL_LABEL);
    expect(html).toContain(DOC_TYPE_LEAFLET_LABEL);
    expect(html).toContain(detailStub.commercialName);
  });
});

describe('HomeScreen vademécum', () => {
  it('muestra el acceso al vademécum en la navegación principal', () => {
    const html = renderToStaticMarkup(
      <HomeScreen
        onScheduleProbe={noopAction}
        onCancelProbe={noopAction}
        onOpenVademecum={() => undefined}
      />,
    );

    expect(html).toContain(OPEN_VADEMECUM_LABEL);
  });
});