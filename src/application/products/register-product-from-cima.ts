import { isConsentGranted } from '../../domain/consent/consent-record.js';
import {
  consentRequired,
  productCimaDuplicate,
  productCimaNregistroInvalid,
} from '../../domain/errors/catalog.js';
import type { CimaMedicinesPort } from '../../domain/cima/cima-medicines-port.js';
import { mapCimaDetailToProductDraft } from '../../domain/cima/map-cima-detail-to-product-draft.js';
import { pauseSchedule as pauseScheduleState } from '../../domain/schedules/schedule.js';
import type { ScheduleRepository } from '../../domain/schedules/schedule-repository.js';
import {
  createProduct,
  editProductFields,
  type ProductFieldInput,
} from '../../domain/products/product.js';
import { mapCimaQueryResult } from '../cima/map-cima-query-result.js';
import { technicalUnexpected, type Result } from '../result.js';
import type { RegisterProductDeps } from './register-product-deps.js';
import { toProductView, type ProductView } from './product-view.js';

export type RegisterProductFromCimaDeps = RegisterProductDeps & {
  cima: CimaMedicinesPort;
  schedules: ScheduleRepository;
};

export type RegisterProductFromCimaCommand = {
  nregistro: string;
  presentationNationalCode?: string;
  name?: string;
  presentation?: string;
  concentration?: string | null;
  notes?: string | null;
};

function trimOptional(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function parseNregistro(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

async function pauseActiveSchedulesForProduct(
  schedules: ScheduleRepository,
  productId: string,
): Promise<boolean> {
  try {
    const rows = await schedules.findAll();
    for (const schedule of rows) {
      if (schedule.productId !== productId || schedule.status !== 'active') {
        continue;
      }
      const paused = pauseScheduleState(schedule);
      await schedules.save(paused);
    }
    return true;
  } catch {
    return false;
  }
}

function applyDraftOverrides(
  draft: ProductFieldInput,
  command: RegisterProductFromCimaCommand,
): ProductFieldInput {
  return {
    ...draft,
    name: trimOptional(command.name) ?? draft.name,
    presentation: trimOptional(command.presentation) ?? draft.presentation,
    concentration:
      command.concentration !== undefined
        ? command.concentration
        : draft.concentration,
    notes: command.notes !== undefined ? command.notes : draft.notes,
  };
}

export async function registerProductFromCima(
  deps: RegisterProductFromCimaDeps,
  command: RegisterProductFromCimaCommand,
): Promise<Result<ProductView>> {
  let currentConsent;
  try {
    currentConsent = await deps.consent.findCurrent();
  } catch {
    return technicalUnexpected();
  }

  if (!isConsentGranted(currentConsent)) {
    return { ok: false, ...consentRequired() };
  }

  const nregistro = parseNregistro(command.nregistro);
  if (nregistro === null) {
    return { ok: false, ...productCimaNregistroInvalid() };
  }

  let existing;
  try {
    existing = await deps.products.findByCimaNregistro(nregistro);
  } catch {
    return technicalUnexpected();
  }

  if (existing?.active) {
    return { ok: false, ...productCimaDuplicate() };
  }

  const detailResult = await deps.cima.findMedicine({ kind: 'nregistro', nregistro });
  if (!detailResult.ok) {
    return mapCimaQueryResult(detailResult);
  }

  const draft = mapCimaDetailToProductDraft(
    detailResult.value,
    command.presentationNationalCode,
  );
  const input = applyDraftOverrides(draft, command);

  if (existing) {
    const updated = editProductFields(existing, input);
    if ('kind' in updated) {
      return { ok: false, kind: updated.kind, code: updated.code };
    }
    const reactivated = { ...updated, active: true };

    try {
      await deps.products.save(reactivated);
    } catch {
      return technicalUnexpected();
    }

    if (!(await pauseActiveSchedulesForProduct(deps.schedules, reactivated.id))) {
      return technicalUnexpected();
    }

    return { ok: true, value: toProductView(reactivated) };
  }

  const id = deps.ids.next();
  const product = createProduct(id, input);
  if ('kind' in product) {
    return { ok: false, kind: product.kind, code: product.code };
  }

  try {
    await deps.products.save(product);
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toProductView(product) };
}