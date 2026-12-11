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
  listenForMedicineBoxCameraRestore,
  takePendingRestoredMedicineBoxCapture,
} from './capacitor-medicine-box-camera.js';

describe('capacitor-medicine-box-camera', () => {
  beforeEach(() => {
    getPlatform.mockReturnValue('android');
    addListener.mockReset();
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
});