import { describe, expect, it } from 'vitest';
import { cimaFail, cimaOk } from '../../domain/cima/cima-query-result.js';
import type { CimaMedicinesPort } from '../../domain/cima/cima-medicines-port.js';
import { cimaUnavailable } from '../../domain/errors/catalog.js';
import { findCimaMedicines } from './find-cima-medicines.js';

function createFakeCima(port: Partial<CimaMedicinesPort>): CimaMedicinesPort {
  return {
    findMedicines: port.findMedicines ?? (async () => cimaOk({ items: [], page: 1, pageSize: 200, totalRows: 0 })),
    findMedicine: port.findMedicine ?? (async () => cimaFail(cimaUnavailable())),
  };
}

describe('findCimaMedicines', () => {
  it('delega la búsqueda normalizada al puerto CIMA', async () => {
    const page = {
      items: [
        {
          nregistro: '51347',
          commercialName: 'ASPIRINA C',
          dose: '400/240 mg/mg',
          presentationHint: 'COMPRIMIDO',
        },
      ],
      page: 1,
      pageSize: 200,
      totalRows: 1,
    };
    const findMedicines = async (query: { mode: string; text: string; page: number }) => {
      expect(query).toEqual({
        mode: 'active_ingredient',
        text: 'ibuprofeno',
        page: 1,
      });
      return cimaOk(page);
    };

    const result = await findCimaMedicines(
      { cima: createFakeCima({ findMedicines }) },
      { mode: 'active_ingredient', text: '  ibuprofeno  ' },
    );

    expect(result).toEqual({ ok: true, value: page });
  });

  it('rechaza búsqueda sin texto', async () => {
    const result = await findCimaMedicines(
      { cima: createFakeCima({}) },
      { mode: 'commercial_name', text: '   ' },
    );

    expect(result).toEqual({ ok: false, kind: 'VALIDATION', code: 'cima.search_text_missing' });
  });

  it('propaga indisponibilidad del servicio CIMA', async () => {
    const result = await findCimaMedicines(
      {
        cima: createFakeCima({
          findMedicines: async () => cimaFail(cimaUnavailable()),
        }),
      },
      { mode: 'national_code', text: '712729' },
    );

    expect(result).toEqual({ ok: false, kind: 'UNAVAILABLE', code: 'cima.unavailable' });
  });
});