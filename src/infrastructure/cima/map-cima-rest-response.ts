import type { CimaMedicineDetail } from '../../domain/cima/cima-medicine-detail.js';
import type { CimaMedicineSummary, CimaMedicineSummaryPage } from '../../domain/cima/cima-medicine-summary.js';
import type {
  CimaRestMedicineDetail,
  CimaRestMedicineSearchResponse,
  CimaRestMedicineSummary,
} from './cima-rest-types.js';

function readName(entity: { nombre?: string } | undefined): string | null {
  const name = entity?.nombre?.trim();
  return name && name.length > 0 ? name : null;
}

function mapSummaryRow(row: CimaRestMedicineSummary): CimaMedicineSummary | null {
  const nregistro = row.nregistro?.trim();
  const commercialName = row.nombre?.trim();
  if (!nregistro || !commercialName) {
    return null;
  }
  const dose = row.dosis?.trim() || null;
  const presentationHint =
    readName(row.formaFarmaceuticaSimplificada) ?? readName(row.formaFarmaceutica);
  return {
    nregistro,
    commercialName,
    dose,
    presentationHint,
  };
}

export function mapCimaRestSearchResponse(body: CimaRestMedicineSearchResponse): CimaMedicineSummaryPage {
  const rawRows = Array.isArray(body.resultados) ? body.resultados : [];
  const items = rawRows
    .map((row) => mapSummaryRow(row))
    .filter((row): row is CimaMedicineSummary => row !== null);
  return {
    items,
    page: typeof body.pagina === 'number' && body.pagina >= 1 ? body.pagina : 1,
    pageSize: typeof body.tamanioPagina === 'number' && body.tamanioPagina >= 1 ? body.tamanioPagina : items.length,
    totalRows: typeof body.totalFilas === 'number' && body.totalFilas >= 0 ? body.totalFilas : items.length,
  };
}

export function mapCimaRestMedicineDetail(body: CimaRestMedicineDetail): CimaMedicineDetail | null {
  const nregistro = body.nregistro?.trim();
  const commercialName = body.nombre?.trim();
  if (!nregistro || !commercialName) {
    return null;
  }

  const activeIngredients = Array.isArray(body.principiosActivos)
    ? body.principiosActivos
        .map((row) => {
          const name = row.nombre?.trim();
          if (!name) {
            return null;
          }
          return {
            name,
            amount: row.cantidad?.trim() || null,
            unit: row.unidad?.trim() || null,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
    : [];

  const presentations = Array.isArray(body.presentaciones)
    ? body.presentaciones
        .map((row) => {
          const nationalCode = row.cn?.trim();
          const name = row.nombre?.trim();
          if (!nationalCode || !name) {
            return null;
          }
          return {
            nationalCode,
            name,
            marketed: row.comerc === true,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
    : [];

  const documents = Array.isArray(body.docs)
    ? body.docs
        .map((row) => {
          const url = row.url?.trim();
          const tipo = row.tipo;
          if (!url || (tipo !== 1 && tipo !== 2)) {
            return null;
          }
          return {
            type: tipo as 1 | 2,
            url,
            htmlUrl: row.urlHtml?.trim() || null,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
    : [];

  const photos = Array.isArray(body.fotos)
    ? body.fotos
        .map((row) => {
          const url = row.url?.trim();
          const type = row.tipo?.trim();
          if (!url || !type) {
            return null;
          }
          return { type, url };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
    : [];

  const administrationRoutes = Array.isArray(body.viasAdministracion)
    ? body.viasAdministracion
        .map((row) => row.nombre?.trim())
        .filter((name): name is string => Boolean(name && name.length > 0))
    : [];

  const activeIngredientsText = body.pactivos?.trim() || null;

  return {
    nregistro,
    commercialName,
    activeIngredients,
    activeIngredientsText,
    dose: body.dosis?.trim() || null,
    pharmaceuticalForm: readName(body.formaFarmaceutica),
    simplifiedPharmaceuticalForm: readName(body.formaFarmaceuticaSimplificada),
    administrationRoutes,
    presentations,
    prescriptionConditions: body.cpresc?.trim() || null,
    holderLaboratory: body.labtitular?.trim() || null,
    documents,
    photos,
  };
}