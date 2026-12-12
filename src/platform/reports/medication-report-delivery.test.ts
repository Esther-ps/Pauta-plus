import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getPlatform } = vi.hoisted(() => ({
  getPlatform: vi.fn(() => 'web'),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: getPlatform },
}));

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Filesystem: { writeFile: vi.fn() },
}));

vi.mock('@capacitor/share', () => ({
  Share: { share: vi.fn() },
}));

import { downloadMedicationReportPdf, saveMedicationReportPdf, shareMedicationReportPdf } from './medication-report-delivery.js';

describe('medication-report-delivery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPlatform.mockReturnValue('web');
  });

  it('descarga el PDF en navegador con nombre de fichero', async () => {
    const click = vi.fn();
    const revokeObjectURL = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:informe');
    const link = { href: '', download: '', click };
    const createElement = vi.fn(() => link);
    vi.stubGlobal('document', { createElement });
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    await downloadMedicationReportPdf(bytes, 'informe-pauta-plus-2026-03-01.pdf');

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(link.download).toBe('informe-pauta-plus-2026-03-01.pdf');
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:informe');
  });

  it('rechaza guardar y compartir fuera de Android', async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    await expect(saveMedicationReportPdf(bytes, 'informe.pdf')).rejects.toThrow('save unavailable');
    await expect(shareMedicationReportPdf(bytes, 'informe.pdf')).rejects.toThrow('share unavailable');
  });
});