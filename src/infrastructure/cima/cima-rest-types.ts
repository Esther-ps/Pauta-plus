export type CimaRestNamedEntity = {
  id?: number;
  nombre?: string;
};

export type CimaRestDocument = {
  tipo?: number;
  url?: string;
  urlHtml?: string;
};

export type CimaRestPhoto = {
  tipo?: string;
  url?: string;
};

export type CimaRestActiveIngredient = {
  nombre?: string;
  cantidad?: string;
  unidad?: string;
};

export type CimaRestPresentation = {
  cn?: string;
  nombre?: string;
  comerc?: boolean;
};

export type CimaRestMedicineSummary = {
  nregistro?: string;
  nombre?: string;
  dosis?: string;
  formaFarmaceutica?: CimaRestNamedEntity;
  formaFarmaceuticaSimplificada?: CimaRestNamedEntity;
};

export type CimaRestMedicineSearchResponse = {
  totalFilas?: number;
  pagina?: number;
  tamanioPagina?: number;
  resultados?: CimaRestMedicineSummary[];
};

export type CimaRestMedicineDetail = CimaRestMedicineSummary & {
  pactivos?: string;
  labtitular?: string;
  cpresc?: string;
  principiosActivos?: CimaRestActiveIngredient[];
  viasAdministracion?: CimaRestNamedEntity[];
  presentaciones?: CimaRestPresentation[];
  docs?: CimaRestDocument[];
  fotos?: CimaRestPhoto[];
};