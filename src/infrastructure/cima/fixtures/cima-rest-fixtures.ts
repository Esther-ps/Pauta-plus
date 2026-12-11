import type { CimaRestMedicineDetail, CimaRestMedicineSearchResponse } from '../cima-rest-types.js';

export const cimaSearchFixture: CimaRestMedicineSearchResponse = {
  totalFilas: 2,
  pagina: 1,
  tamanioPagina: 200,
  resultados: [
    {
      nregistro: '51347',
      nombre: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES',
      dosis: '400/240 mg/mg',
      formaFarmaceuticaSimplificada: { id: 13, nombre: 'COMPRIMIDO EFERVESCENTE' },
    },
    {
      nregistro: '80298',
      nombre: 'GRIPPOSTAD CON IBUPROFENO 200 MG/5 MG COMPRIMIDOS',
      dosis: '200 mg/5 mg',
      formaFarmaceutica: { id: 42, nombre: 'COMPRIMIDO RECUBIERTO CON PELÍCULA' },
    },
  ],
};

export const cimaDetailFixture: CimaRestMedicineDetail = {
  nregistro: '51347',
  nombre: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES',
  pactivos: 'ACETILSALICILICO ACIDO, ASCORBICO ACIDO',
  labtitular: 'Bayer Hispania S.L.',
  cpresc: 'Sin Receta',
  dosis: '400/240 mg/mg',
  principiosActivos: [
    { nombre: 'ACETILSALICILICO ACIDO', cantidad: '400', unidad: 'mg' },
    { nombre: 'ASCORBICO ACIDO', cantidad: '240', unidad: 'mg' },
  ],
  viasAdministracion: [{ id: 48, nombre: 'VÍA ORAL' }],
  presentaciones: [
    {
      cn: '712729',
      nombre: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES , 10 comprimidos',
      comerc: true,
    },
  ],
  formaFarmaceutica: { id: 43, nombre: 'COMPRIMIDO EFERVESCENTE' },
  formaFarmaceuticaSimplificada: { id: 13, nombre: 'COMPRIMIDO EFERVESCENTE' },
  docs: [
    {
      tipo: 1,
      url: 'https://cima.aemps.es/cima/pdfs/ft/51347/FT_51347.pdf',
      urlHtml: 'https://cima.aemps.es/cima/dochtml/ft/51347/FT_51347.html',
    },
    {
      tipo: 2,
      url: 'https://cima.aemps.es/cima/pdfs/p/51347/P_51347.pdf',
      urlHtml: 'https://cima.aemps.es/cima/dochtml/p/51347/P_51347.html',
    },
  ],
  fotos: [
    {
      tipo: 'materialas',
      url: 'https://cima.aemps.es/cima/fotos/thumbnails/materialas/51347/51347_materialas.jpg',
    },
  ],
};