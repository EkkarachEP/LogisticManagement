import type { GoogleApiCall } from '../domain/schemas';
import type { Pricing } from './pricing';

export interface UsageRow {
  sku: string;
  calls: number;
  units: number;
  freePerMonth: number;
  billableUnits: number;
  pricePer1000: number | null;
  costUsd: number;
}

export interface UsageReport {
  month: string;
  currency: string;
  pricingCheckedAt: string;
  rows: UsageRow[];
  totalUsd: number;
  failedCalls: number;
}

const billed = (c: GoogleApiCall) => c.httpStatus !== null && c.httpStatus >= 200 && c.httpStatus < 300;

/** Monthly estimate from our own log: successful calls only, free cap per SKU, first price tier. */
export function buildUsageReport(month: string, calls: GoogleApiCall[], pricing: Pricing): UsageReport {
  const bySku = new Map<string, { calls: number; units: number }>();
  for (const sku of Object.keys(pricing.skus)) bySku.set(sku, { calls: 0, units: 0 });

  let failedCalls = 0;
  for (const c of calls) {
    if (!billed(c)) {
      failedCalls++;
      continue;
    }
    const agg = bySku.get(c.sku) ?? { calls: 0, units: 0 };
    agg.calls++;
    agg.units += c.billableUnits;
    bySku.set(c.sku, agg);
  }

  const rows: UsageRow[] = [...bySku].map(([sku, agg]) => {
    const price = pricing.skus[sku];
    const freePerMonth = price?.freePerMonth ?? 0;
    const billableUnits = Math.max(0, agg.units - freePerMonth);
    const costUsd = price ? round2((billableUnits * price.pricePer1000) / 1000) : 0;
    return { sku, calls: agg.calls, units: agg.units, freePerMonth, billableUnits, pricePer1000: price?.pricePer1000 ?? null, costUsd };
  });

  return {
    month,
    currency: pricing.currency,
    pricingCheckedAt: pricing.checkedAt,
    rows,
    totalUsd: round2(rows.reduce((s, r) => s + r.costUsd, 0)),
    failedCalls,
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
