import { z } from 'zod';
import { notFound } from '../http/errors';

export function idParam(raw: unknown): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw notFound('record');
  return id;
}

/** "true" / "false" query string → boolean; absent → undefined. */
export const boolQuery = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === 'true'));
