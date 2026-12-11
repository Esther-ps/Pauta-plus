import { describe, expect, it } from 'vitest';
import {
  CIMA_REST_BASE_URL,
  createCimaRestMedicinesClient,
  type CimaHttpFetch,
} from './create-cima-rest-medicines-client.js';
import { cimaDetailFixture, cimaSearchFixture } from './fixtures/cima-rest-fixtures.js';

function jsonResponse(body: unknown, status = 200): Awaited<ReturnType<CimaHttpFetch>> {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
  };
}

describe('createCimaRestMedicinesClient', () => {
  it('consulta medicamentos por nombre sin salir del host oficial', async () => {
    const calls: string[] = [];
    const client = createCimaRestMedicinesClient({
      fetchImpl: async (url) => {
        calls.push(url);
        return jsonResponse(cimaSearchFixture);
      },
    });

    const result = await client.findMedicines({
      mode: 'commercial_name',
      text: 'aspirina',
      page: 1,
    });

    expect(calls[0]).toMatch(
      `${CIMA_REST_BASE_URL}medicamentos?nombre=aspirina&pagina=1`,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.items[0]?.nregistro).toBe('51347');
    }
  });

  it('mapea principio activo y código nacional en la URL', async () => {
    const calls: string[] = [];
    const client = createCimaRestMedicinesClient({
      fetchImpl: async (url) => {
        calls.push(url);
        return jsonResponse(cimaSearchFixture);
      },
    });

    await client.findMedicines({ mode: 'active_ingredient', text: 'ibuprofeno', page: 1 });
    await client.findMedicines({ mode: 'national_code', text: '712729', page: 2 });

    expect(calls[0]).toContain('practiv1=ibuprofeno');
    expect(calls[1]).toContain('cn=712729');
    expect(calls[1]).toContain('pagina=2');
  });

  it('devuelve detalle por nregistro y responde not_found ante 404', async () => {
    const client = createCimaRestMedicinesClient({
      fetchImpl: async (url) => {
        if (url.includes('medicamento?nregistro=51347')) {
          return jsonResponse(cimaDetailFixture);
        }
        return jsonResponse({}, 404);
      },
    });

    const ok = await client.findMedicine({ kind: 'nregistro', nregistro: '51347' });
    const missing = await client.findMedicine({ kind: 'nregistro', nregistro: '99999' });

    expect(ok.ok).toBe(true);
    expect(missing).toEqual({ ok: false, error: { kind: 'NOT_FOUND', code: 'cima.not_found' } });
  });

  it('traduce fallos de red a cima.unavailable', async () => {
    const client = createCimaRestMedicinesClient({
      fetchImpl: async () => {
        throw new Error('offline');
      },
    });

    const result = await client.findMedicines({
      mode: 'commercial_name',
      text: 'aspirina',
      page: 1,
    });

    expect(result).toEqual({
      ok: false,
      error: { kind: 'UNAVAILABLE', code: 'cima.unavailable' },
    });
  });
});