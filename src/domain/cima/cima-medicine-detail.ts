export type CimaDocumentLink = {
  type: 1 | 2;
  url: string;
  htmlUrl: string | null;
};

export type CimaPhoto = {
  type: string;
  url: string;
};

export type CimaActiveIngredient = {
  name: string;
  amount: string | null;
  unit: string | null;
};

export type CimaPresentation = {
  nationalCode: string;
  name: string;
  marketed: boolean;
};

export type CimaMedicineDetail = {
  nregistro: string;
  commercialName: string;
  activeIngredients: CimaActiveIngredient[];
  activeIngredientsText: string | null;
  dose: string | null;
  pharmaceuticalForm: string | null;
  simplifiedPharmaceuticalForm: string | null;
  administrationRoutes: string[];
  presentations: CimaPresentation[];
  prescriptionConditions: string | null;
  holderLaboratory: string | null;
  documents: CimaDocumentLink[];
  photos: CimaPhoto[];
};