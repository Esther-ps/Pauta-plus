import { App } from '@capacitor/app';
import { Camera, CameraResultType, CameraSource, type Photo } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import type { MedicineBoxCaptureSource } from '../../domain/scan/medicine-box-image-port.js';
export type MedicineBoxCameraCaptureLimits = Readonly<{
  width: number;
  height: number;
  quality: number;
}>;

export type MedicineBoxCameraCapture = Readonly<{
  outcome: 'captured';
  filePath: string;
  previewUri: string;
}>;

export type MedicineBoxCameraCaptureError = Readonly<{
  outcome: 'cancelled' | 'permission_denied' | 'unavailable';
}>;

export type MedicineBoxCameraCaptureResult = MedicineBoxCameraCapture | MedicineBoxCameraCaptureError;

export function isMedicineBoxCameraCaptureError(
  result: MedicineBoxCameraCaptureResult,
): result is MedicineBoxCameraCaptureError {
  return result.outcome !== 'captured';
}

let restoreListenerBound = false;
let pendingRestoredCapture: MedicineBoxCameraCapture | null = null;

function toCameraSource(source: MedicineBoxCaptureSource): CameraSource {
  return source === 'camera' ? CameraSource.Camera : CameraSource.Photos;
}

function photosPickerAllowed(state: string | undefined): boolean {
  return state === 'granted' || state === 'limited';
}

function toCaptureValue(photo: Photo): MedicineBoxCameraCaptureResult {
  const filePath = photo.path ?? '';
  const previewUri = photo.webPath ?? photo.path ?? '';
  if (!filePath || !previewUri) {
    return { outcome: 'unavailable' };
  }
  return { outcome: 'captured', filePath, previewUri };
}

function isPermissionError(message: string): boolean {
  const normalized = message.toLowerCase();
  return normalized.includes('permission') || normalized.includes('denied');
}

function isUserCancel(message: string): boolean {
  const normalized = message.toLowerCase();
  return normalized.includes('cancel') || normalized.includes('canceled');
}

export async function captureMedicineBoxPhoto(
  source: MedicineBoxCaptureSource,
  limits: MedicineBoxCameraCaptureLimits,
): Promise<MedicineBoxCameraCaptureResult> {
  const platform = Capacitor.getPlatform();
  if (platform !== 'android' && platform !== 'ios') {
    return { outcome: 'unavailable' };
  }

  try {
    const permissions = await Camera.checkPermissions();
    if (source === 'camera' && permissions.camera !== 'granted') {
      const requested = await Camera.requestPermissions({ permissions: ['camera'] });
      if (requested.camera !== 'granted') {
        return { outcome: 'permission_denied' };
      }
    }
    if (source === 'gallery' && !photosPickerAllowed(permissions.photos)) {
      const requested = await Camera.requestPermissions({ permissions: ['photos'] });
      if (!photosPickerAllowed(requested.photos)) {
        return { outcome: 'permission_denied' };
      }
    }

    const photo = await Camera.getPhoto({
      source: toCameraSource(source),
      resultType: CameraResultType.Uri,
      quality: limits.quality,
      width: limits.width,
      height: limits.height,
      correctOrientation: true,
    });
    return toCaptureValue(photo);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (isUserCancel(message)) {
      return { outcome: 'cancelled' };
    }
    if (isPermissionError(message)) {
      return { outcome: 'permission_denied' };
    }
    return { outcome: 'unavailable' };
  }
}

export function listenForMedicineBoxCameraRestore(): void {
  if (restoreListenerBound || Capacitor.getPlatform() !== 'android') {
    return;
  }
  restoreListenerBound = true;

  void App.addListener('appRestoredResult', (event) => {
    if (event.pluginId !== 'Camera' || event.methodName !== 'getPhoto' || !event.success) {
      return;
    }
    const capture = toCaptureValue(event.data as Photo);
    if (capture.outcome === 'captured') {
      pendingRestoredCapture = capture;
    }
  });
}

export function takePendingRestoredMedicineBoxCapture(): MedicineBoxCameraCapture | null {
  const capture = pendingRestoredCapture;
  pendingRestoredCapture = null;
  return capture;
}