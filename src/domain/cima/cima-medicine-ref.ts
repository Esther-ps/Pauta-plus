export type CimaMedicineRef =
  | { kind: 'nregistro'; nregistro: string }
  | { kind: 'national_code'; cn: string };