import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const SAVED_REPORTS_PATH = 'pauta-plus/informes';
const SHARE_TEMP_PATH = 'pauta-plus/share-temp';
/** Tiempo para que la app receptora lea el PDF antes de borrar la copia temporal de compartir. */
export const MEDICATION_REPORT_SHARE_TEMP_CLEANUP_MS = 60_000;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function downloadMedicationReportPdf(bytes: Uint8Array, filename: string): Promise<void> {
  const buffer = Uint8Array.from(bytes);
  const blob = new Blob([buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function deleteCacheFile(relativePath: string): Promise<void> {
  try {
    await Filesystem.deleteFile({ path: relativePath, directory: Directory.Cache });
  } catch {
    // El sistema puede haberlo reclamado o el fichero ya no existe.
  }
}

export function scheduleShareTempCleanup(relativePath: string, delayMs = MEDICATION_REPORT_SHARE_TEMP_CLEANUP_MS): void {
  setTimeout(() => {
    void deleteCacheFile(relativePath);
  }, delayMs);
}

async function writeShareTempFile(bytes: Uint8Array, filename: string): Promise<{ uri: string; path: string }> {
  const path = `${SHARE_TEMP_PATH}/${Date.now()}-${filename}`;
  const written = await Filesystem.writeFile({
    path,
    data: toBase64(bytes),
    directory: Directory.Cache,
    recursive: true,
  });
  return { uri: written.uri, path };
}

export async function saveMedicationReportPdf(bytes: Uint8Array, filename: string): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') {
    throw new Error('save unavailable');
  }
  await Filesystem.writeFile({
    path: `${SAVED_REPORTS_PATH}/${filename}`,
    data: toBase64(bytes),
    directory: Directory.Documents,
    recursive: true,
  });
}

export async function shareMedicationReportPdf(bytes: Uint8Array, filename: string): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') {
    throw new Error('share unavailable');
  }
  const temp = await writeShareTempFile(bytes, filename);
  try {
    await Share.share({
      title: filename,
      files: [temp.uri],
      dialogTitle: 'Compartir informe PDF',
    });
  } finally {
    scheduleShareTempCleanup(temp.path);
  }
}

export function medicationReportNativeDeliveryAvailable(): boolean {
  return Capacitor.getPlatform() === 'android';
}