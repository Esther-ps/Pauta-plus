import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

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

async function writeAndroidReportFile(bytes: Uint8Array, filename: string): Promise<string> {
  const written = await Filesystem.writeFile({
    path: filename,
    data: toBase64(bytes),
    directory: Directory.Cache,
    recursive: true,
  });
  return written.uri;
}

export async function saveMedicationReportPdf(bytes: Uint8Array, filename: string): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') {
    throw new Error('save unavailable');
  }
  await writeAndroidReportFile(bytes, filename);
}

export async function shareMedicationReportPdf(bytes: Uint8Array, filename: string): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') {
    throw new Error('share unavailable');
  }
  const uri = await writeAndroidReportFile(bytes, filename);
  await Share.share({
    title: filename,
    files: [uri],
    dialogTitle: 'Compartir informe PDF',
  });
}

export function medicationReportNativeDeliveryAvailable(): boolean {
  return Capacitor.getPlatform() === 'android';
}