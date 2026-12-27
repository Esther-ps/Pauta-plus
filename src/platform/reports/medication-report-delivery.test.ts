import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getPlatform, writeFile, deleteFile, share } = vi.hoisted(() => ({
  getPlatform: vi.fn(() => 'web'),
  writeFile: vi.fn(async () => ({ uri: 'file://cache/temp.pdf' })),
  deleteFile: vi.fn(async () => undefined),
  share: vi.fn(async () => undefined),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: getPlatform },
}));

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE', Documents: 'DOCUMENTS' },
  Filesystem: { writeFile, deleteFile },
}));

vi.mock('@capacitor/share', () => ({
  Share: { share },
}));

import {
  downloadMedicationReportPdf,
  MEDICATION_REPORT_SHARE_TEMP_CLEANUP_MS,
  medicationReportNativeDeliveryAvailable,
  saveMedicationReportPdf,
  scheduleShareTempCleanup,
  shareMedicationReportPdf,
} from './medication-report-delivery.js';

describe('medication-report-delivery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPlatform.mockReturnValue('web');
    vi.useRealTimers();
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

  it('keeps native pdf delivery on android', async () => {
    getPlatform.mockReturnValue('android');
    expect(medicationReportNativeDeliveryAvailable()).toBe(true);

    getPlatform.mockReturnValue('ios');
    expect(medicationReportNativeDeliveryAvailable()).toBe(false);
    const bytes = new Uint8Array([1, 2, 3]);
    await expect(saveMedicationReportPdf(bytes, 'informe.pdf')).rejects.toThrow('save unavailable');
    await expect(shareMedicationReportPdf(bytes, 'informe.pdf')).rejects.toThrow('share unavailable');
    expect(writeFile).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
  });

  it('rechaza guardar y compartir fuera de Android', async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    await expect(saveMedicationReportPdf(bytes, 'informe.pdf')).rejects.toThrow('save unavailable');
    await expect(shareMedicationReportPdf(bytes, 'informe.pdf')).rejects.toThrow('share unavailable');
  });

  it('guarda el PDF en Documents en Android', async () => {
    getPlatform.mockReturnValue('android');
    const bytes = new Uint8Array([1, 2, 3]);
    await saveMedicationReportPdf(bytes, 'informe-pauta-plus-2026-03-01.pdf');
    expect(writeFile).toHaveBeenCalledWith(expect.objectContaining({
      directory: 'DOCUMENTS',
      path: 'pauta-plus/informes/informe-pauta-plus-2026-03-01.pdf',
      recursive: true,
    }));
  });

  it('comparte desde caché temporal y programa borrado diferido', async () => {
    vi.useFakeTimers();
    getPlatform.mockReturnValue('android');
    const bytes = new Uint8Array([1, 2, 3]);
    await shareMedicationReportPdf(bytes, 'informe.pdf');
    expect(writeFile).toHaveBeenCalledWith(expect.objectContaining({
      directory: 'CACHE',
      path: expect.stringMatching(/^pauta-plus\/share-temp\/\d+-informe\.pdf$/),
    }));
    expect(share).toHaveBeenCalledOnce();
    expect(deleteFile).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(MEDICATION_REPORT_SHARE_TEMP_CLEANUP_MS);
    expect(deleteFile).toHaveBeenCalledWith(expect.objectContaining({
      directory: 'CACHE',
      path: expect.stringMatching(/^pauta-plus\/share-temp\/\d+-informe\.pdf$/),
    }));
  });

  it('no borra ficheros guardados por el usuario al programar limpieza de compartir', async () => {
    vi.useFakeTimers();
    scheduleShareTempCleanup('pauta-plus/share-temp/1-informe.pdf', 1000);
    await vi.advanceTimersByTimeAsync(1000);
    expect(deleteFile).toHaveBeenCalledWith({ path: 'pauta-plus/share-temp/1-informe.pdf', directory: 'CACHE' });
    expect(deleteFile).not.toHaveBeenCalledWith(expect.objectContaining({ directory: 'DOCUMENTS' }));
  });
});