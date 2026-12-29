import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Photo } from '@capacitor/camera';

const { getPlatform, addListener, checkPermissions, requestPermissions, getPhoto } = vi.hoisted(
  () => ({
    getPlatform: vi.fn(() => 'android'),
    addListener: vi.fn(),
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    getPhoto: vi.fn(),
  }),
);

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: getPlatform,
  },
}));

vi.mock('@capacitor/app', () => ({
  App: {
    addListener,
  },
}));

vi.mock('@capacitor/camera', () => ({
  Camera: {
    checkPermissions,
    requestPermissions,
    getPhoto,
  },
  CameraResultType: { Uri: 'uri' },
  CameraSource: { Camera: 'CAMERA', Photos: 'PHOTOS' },
}));

import {
  captureMedicineBoxPhoto,
  listenForMedicineBoxCameraRestore,
  takePendingRestoredMedicineBoxCapture,
} from './capacitor-medicine-box-camera.js';

describe('capacitor-medicine-box-camera', () => {
  beforeEach(() => {
    getPlatform.mockReturnValue('android');
    addListener.mockReset();
    checkPermissions.mockReset();
    requestPermissions.mockReset();
    getPhoto.mockReset();
  });

  it('restores a camera result as preview only', async () => {
    let restoredHandler: ((event: unknown) => void) | undefined;
    addListener.mockImplementation(async (_event, handler) => {
      restoredHandler = handler as (event: unknown) => void;
      return { remove: vi.fn() };
    });

    listenForMedicineBoxCameraRestore();
    expect(addListener).toHaveBeenCalledWith('appRestoredResult', expect.any(Function));

    const photo: Photo = {
      path: '/data/cache/photo.jpg',
      webPath: 'file://preview.jpg',
      format: 'jpeg',
      saved: false,
    };

    restoredHandler?.({
      pluginId: 'Camera',
      methodName: 'getPhoto',
      success: true,
      data: photo,
    });

    const pending = takePendingRestoredMedicineBoxCapture();
    expect(pending).toEqual({
      outcome: 'captured',
      filePath: '/data/cache/photo.jpg',
      previewUri: 'file://preview.jpg',
    });
    expect(takePendingRestoredMedicineBoxCapture()).toBeNull();
  });

  it('en iOS pide la cámara y devuelve la foto', async () => {
    getPlatform.mockReturnValue('ios');
    checkPermissions.mockResolvedValue({ camera: 'prompt', photos: 'prompt' });
    requestPermissions.mockResolvedValue({ camera: 'granted', photos: 'prompt' });
    getPhoto.mockResolvedValue({
      path: '/tmp/photo.jpg',
      webPath: 'file://photo.jpg',
      format: 'jpeg',
      saved: false,
    });

    const result = await captureMedicineBoxPhoto('camera', { width: 1920, height: 1920, quality: 85 });

    expect(requestPermissions).toHaveBeenCalledWith({ permissions: ['camera'] });
    expect(getPhoto).toHaveBeenCalledWith({
      source: 'CAMERA',
      resultType: 'uri',
      quality: 85,
      width: 1920,
      height: 1920,
      correctOrientation: true,
    });
    expect(result).toEqual({
      outcome: 'captured',
      filePath: '/tmp/photo.jpg',
      previewUri: 'file://photo.jpg',
    });
  });

  it('en iOS pide la galería y devuelve la foto', async () => {
    getPlatform.mockReturnValue('ios');
    checkPermissions.mockResolvedValue({ camera: 'granted', photos: 'prompt' });
    requestPermissions.mockResolvedValue({ camera: 'granted', photos: 'granted' });
    getPhoto.mockResolvedValue({
      path: '/tmp/gallery.jpg',
      webPath: 'file://gallery.jpg',
      format: 'jpeg',
      saved: false,
    });

    const result = await captureMedicineBoxPhoto('gallery', { width: 1920, height: 1920, quality: 85 });

    expect(requestPermissions).toHaveBeenCalledWith({ permissions: ['photos'] });
    expect(getPhoto).toHaveBeenCalledWith({
      source: 'PHOTOS',
      resultType: 'uri',
      quality: 85,
      width: 1920,
      height: 1920,
      correctOrientation: true,
    });
    expect(result).toEqual({
      outcome: 'captured',
      filePath: '/tmp/gallery.jpg',
      previewUri: 'file://gallery.jpg',
    });
  });

  it('en iOS el acceso limitado a la galería abre el selector', async () => {
    getPlatform.mockReturnValue('ios');
    checkPermissions.mockResolvedValue({ camera: 'granted', photos: 'limited' });
    getPhoto.mockResolvedValue({
      path: '/tmp/limited.jpg',
      webPath: 'file://limited.jpg',
      format: 'jpeg',
      saved: false,
    });

    const result = await captureMedicineBoxPhoto('gallery', { width: 1920, height: 1920, quality: 85 });

    expect(requestPermissions).not.toHaveBeenCalled();
    expect(getPhoto).toHaveBeenCalled();
    expect(result).toEqual({
      outcome: 'captured',
      filePath: '/tmp/limited.jpg',
      previewUri: 'file://limited.jpg',
    });
  });

  it('en iOS un permiso denegado no devuelve foto', async () => {
    getPlatform.mockReturnValue('ios');
    checkPermissions.mockResolvedValue({ camera: 'granted', photos: 'prompt' });
    requestPermissions.mockResolvedValue({ camera: 'granted', photos: 'denied' });

    const result = await captureMedicineBoxPhoto('gallery', { width: 1920, height: 1920, quality: 85 });

    expect(requestPermissions).toHaveBeenCalledWith({ permissions: ['photos'] });
    expect(getPhoto).not.toHaveBeenCalled();
    expect(result).toEqual({ outcome: 'permission_denied' });
  });

  it('en iOS cancelar el selector no devuelve foto', async () => {
    getPlatform.mockReturnValue('ios');
    checkPermissions.mockResolvedValue({ camera: 'granted', photos: 'granted' });
    getPhoto.mockRejectedValue(new Error('User cancelled photos app'));

    const result = await captureMedicineBoxPhoto('gallery', { width: 1920, height: 1920, quality: 85 });

    expect(result).toEqual({ outcome: 'cancelled' });
  });

  it('en la web no abre la cámara', async () => {
    getPlatform.mockReturnValue('web');

    const result = await captureMedicineBoxPhoto('camera', { width: 1920, height: 1920, quality: 85 });

    expect(result).toEqual({ outcome: 'unavailable' });
    expect(checkPermissions).not.toHaveBeenCalled();
    expect(getPhoto).not.toHaveBeenCalled();
  });
});