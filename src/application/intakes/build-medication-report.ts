import { intakeDateInvalid } from '../../domain/errors/catalog.js';
import type { Product } from '../../domain/products/product.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import {
  assembleMedicationReport,
  buildMedicationReportScheduleSections,
  validateMedicationReportRange,
} from '../../domain/intakes/medication-report.js';
import type { MedicationReport } from '../../domain/intakes/medication-report.js';
import { summarizeIntakes } from '../../domain/intakes/intake-summary.js';
import type { Result } from '../result.js';
import { localDate, validCivilDate, withIntakeConsent, type IntakeDeps } from './intake-access.js';
import type { IntakeHistoryQuery } from './find-intake-history.js';
import { ensureIntakesThrough } from './intake-generation.js';

export type MedicationReportDeps = IntakeDeps & Readonly<{ products: ProductRepository }>;

async function loadReferencedProducts(
  products: ProductRepository,
  productIds: Iterable<string>,
): Promise<Map<string, Product>> {
  const map = new Map<string, Product>();
  for (const productId of productIds) {
    const product = await products.findById(productId);
    if (product) map.set(productId, product);
  }
  return map;
}

export async function buildMedicationReport(
  deps: MedicationReportDeps,
  query: IntakeHistoryQuery,
): Promise<Result<MedicationReport>> {
  if (!validCivilDate(query.fromDate) || !validCivilDate(query.throughDate)) {
    return { ok: false, ...intakeDateInvalid() };
  }
  const rangeError = validateMedicationReportRange(query.fromDate, query.throughDate);
  if (rangeError !== null) return { ok: false, ...rangeError };

  return withIntakeConsent(deps, async () => {
    const today = localDate(deps.clock());
    const materializeThrough = query.throughDate < today ? query.throughDate : today;
    if (query.fromDate <= today) {
      await ensureIntakesThrough(deps.intakes, deps.schedules, deps.consent, materializeThrough, query.fromDate);
    }

    const history = await deps.intakes.findHistory(query);
    const sortedHistory = [...history].sort((left, right) =>
      right.plannedDate.localeCompare(left.plannedDate) || right.plannedTime.localeCompare(left.plannedTime),
    );
    const summary = summarizeIntakes(sortedHistory, query.fromDate, query.throughDate, deps.clock());
    const scheduleRecords = await deps.schedules.findAll();

    const productIds = new Set<string>();
    for (const intake of sortedHistory) productIds.add(intake.productId);
    for (const record of scheduleRecords) productIds.add(record.schedule.productId);
    if (query.productId) productIds.add(query.productId);

    const products = await loadReferencedProducts(deps.products, productIds);
    const scheduleSections = buildMedicationReportScheduleSections(
      scheduleRecords,
      products,
      query.fromDate,
      query.throughDate,
      query.productId,
    );

    return {
      ok: true,
      value: assembleMedicationReport({
        generatedAt: deps.clock().toISOString(),
        fromDate: query.fromDate,
        throughDate: query.throughDate,
        productId: query.productId,
        summary,
        scheduleSections,
        history: sortedHistory,
      }),
    };
  });
}