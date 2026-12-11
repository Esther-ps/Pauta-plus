export type CimaMedicineSummary = {
  nregistro: string;
  commercialName: string;
  dose: string | null;
  presentationHint: string | null;
};

export type CimaMedicineSummaryPage = {
  items: CimaMedicineSummary[];
  page: number;
  pageSize: number;
  totalRows: number;
};