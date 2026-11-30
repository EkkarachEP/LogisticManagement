import type { JsonlLog } from '../storage/jsonlLog';
import type { GoogleApiCall } from '../domain/schemas';

/**
 * Google's terms restrict keeping their content (requirement-v1 Q1). Response bodies are
 * debugging aids only: drop them after `days`, keep the line and its billable units.
 */
export async function purgeOldResponseBodies(log: JsonlLog<GoogleApiCall>, now: Date, days: number): Promise<void> {
  const cutoff = new Date(now.getTime() - days * 86_400_000).toISOString();
  for (const month of await log.months()) {
    if (`${month}-01T00:00:00.000Z` > cutoff) continue; // the whole month is newer than the cutoff
    await log.rewriteMonth(month, (e) =>
      e.calledAt < cutoff && e.responseBody !== null ? { ...e, responseBody: null, responseBodyPurged: true } : e,
    );
  }
}
