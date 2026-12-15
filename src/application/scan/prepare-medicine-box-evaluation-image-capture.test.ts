import { describe, expect, it, vi } from 'vitest';
import { EVALUATION_IMAGE_TEST_JPEG_DATA_URL } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import { prepareMedicineBoxEvaluationImageCaptureIfAllowed } from './prepare-medicine-box-evaluation-image-capture.js';

const prepared = {
  evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
  evaluationImageEncodedBytes: 512,
};

describe('prepareMedicineBoxEvaluationImageCaptureIfAllowed', () => {
  it('returns null without calling prepare when the build flag is off', async () => {
    const prepareBounded = vi.fn(async () => prepared);
    const result = await prepareMedicineBoxEvaluationImageCaptureIfAllowed(
      {
        scanEvaluationImagesEnabled: false,
        isPostHogConfigured: () => true,
        isScanTelemetryConsentGranted: async () => true,
        isScanEvaluationImageConsentGranted: async () => true,
        prepareBounded,
      },
      '/cache/photo.jpg',
    );
    expect(result).toBeNull();
    expect(prepareBounded).not.toHaveBeenCalled();
  });

  it('returns null without calling prepare when PostHog is not configured', async () => {
    const prepareBounded = vi.fn(async () => prepared);
    const result = await prepareMedicineBoxEvaluationImageCaptureIfAllowed(
      {
        scanEvaluationImagesEnabled: true,
        isPostHogConfigured: () => false,
        isScanTelemetryConsentGranted: async () => true,
        isScanEvaluationImageConsentGranted: async () => true,
        prepareBounded,
      },
      '/cache/photo.jpg',
    );
    expect(result).toBeNull();
    expect(prepareBounded).not.toHaveBeenCalled();
  });

  it('returns null without calling prepare when scan telemetry consent is missing', async () => {
    const prepareBounded = vi.fn(async () => prepared);
    const result = await prepareMedicineBoxEvaluationImageCaptureIfAllowed(
      {
        scanEvaluationImagesEnabled: true,
        isPostHogConfigured: () => true,
        isScanTelemetryConsentGranted: async () => false,
        isScanEvaluationImageConsentGranted: async () => true,
        prepareBounded,
      },
      '/cache/photo.jpg',
    );
    expect(result).toBeNull();
    expect(prepareBounded).not.toHaveBeenCalled();
  });

  it('returns null without calling prepare when evaluation image consent is missing', async () => {
    const prepareBounded = vi.fn(async () => prepared);
    const result = await prepareMedicineBoxEvaluationImageCaptureIfAllowed(
      {
        scanEvaluationImagesEnabled: true,
        isPostHogConfigured: () => true,
        isScanTelemetryConsentGranted: async () => true,
        isScanEvaluationImageConsentGranted: async () => false,
        prepareBounded,
      },
      '/cache/photo.jpg',
    );
    expect(result).toBeNull();
    expect(prepareBounded).not.toHaveBeenCalled();
  });

  it('prepares when flag, PostHog and both consents are granted', async () => {
    const prepareBounded = vi.fn(async () => prepared);
    const result = await prepareMedicineBoxEvaluationImageCaptureIfAllowed(
      {
        scanEvaluationImagesEnabled: true,
        isPostHogConfigured: () => true,
        isScanTelemetryConsentGranted: async () => true,
        isScanEvaluationImageConsentGranted: async () => true,
        prepareBounded,
      },
      '/cache/photo.jpg',
    );
    expect(prepareBounded).toHaveBeenCalledWith('/cache/photo.jpg');
    expect(result).toEqual(prepared);
  });
});