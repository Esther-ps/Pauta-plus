import { isConsentGranted } from '../../domain/consent/consent-record.js';
import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import { consentRequired } from '../../domain/errors/catalog.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import type { ScheduleRepository } from '../../domain/schedules/schedule-repository.js';
import { technicalUnexpected, type Result } from '../result.js';

export type ScheduleAccessDeps = {
  consent: ConsentRepository;
  schedules: ScheduleRepository;
};

export type ScheduleProductDeps = ScheduleAccessDeps & {
  products: ProductRepository;
};

export async function withScheduleConsent<T>(
  consent: ConsentRepository,
  operation: () => Promise<Result<T>>,
): Promise<Result<T>> {
  try {
    if (!isConsentGranted(await consent.findCurrent())) {
      return { ok: false, ...consentRequired() };
    }
    return await operation();
  } catch {
    return technicalUnexpected();
  }
}
