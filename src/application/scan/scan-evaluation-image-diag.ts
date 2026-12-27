import { readAppReleaseChannelFromVite } from '../release/app-release-channel.js';

/**
 * Logs temporales de diagnóstico para el modo evaluación visual (sin imágenes ni datos personales).
 * Activa con VITE_SCAN_EVALUATION_DIAG=true en el build.
 */

export type ScanEvaluationDiagReason =
  | 'build_flag_off'
  | 'posthog_not_configured'
  | 'telemetry_consent_missing'
  | 'evaluation_consent_missing'
  | 'consent_check_failed'
  | 'prepare_bounded_threw'
  | 'prepare_no_image_element'
  | 'prepare_image_load_failed'
  | 'prepare_image_empty_dimensions'
  | 'prepare_no_canvas'
  | 'prepare_no_canvas_context'
  | 'prepare_data_url_failed'
  | 'prepare_data_url_invalid_or_too_large'
  | 'prepare_timed_out'
  | 'adapter_prepare_skipped_no_hook'
  | 'adapter_prepare_start'
  | 'adapter_prepare_done'
  | 'adapter_prepare_threw'
  | 'enqueue_callback_missing'
  | 'enqueue_missing_metrics'
  | 'enqueue_missing_prepared_image'
  | 'enqueue_missing_error_code'
  | 'enqueue_dispatch'
  | 'record_build_payload_failed'
  | 'record_consents_block'
  | 'record_controller_reject'
  | 'record_enqueued';

export function isScanLocalDiagEnabled(): boolean {
  return diagEnabled();
}

function diagEnabled(): boolean {
  const viteEnv = (import.meta as ImportMeta & { env?: { PROD?: boolean } & Record<string, unknown> }).env;
  if (viteEnv?.PROD === true && readAppReleaseChannelFromVite() === 'production') {
    return false;
  }
  const env = viteEnv;
  const raw = env?.VITE_SCAN_EVALUATION_DIAG;
  if (typeof raw !== 'string') {
    return false;
  }
  const normalized = raw.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
}

export function logScanEvaluationDiag(
  phase: string,
  detail?: Readonly<Record<string, string | number | boolean | null>>,
): void {
  if (!diagEnabled()) {
    return;
  }
  console.info('[pauta+ scan-eval]', phase, detail ?? {});
}

export function scanEvaluationDiagReason(reason: ScanEvaluationDiagReason): ScanEvaluationDiagReason {
  return reason;
}