import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { NotFoundError } from '../storage/jsonCollection';
import { NoRouteError } from '../routing/nearestNeighbor';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const validation = (message: string, details?: unknown) => new HttpError(400, 'VALIDATION', message, details);
export const notFound = (what: string) => new HttpError(404, 'NOT_FOUND', `${what} not found`);

export class GoogleApiError extends Error {
  constructor(
    readonly api: string,
    readonly httpStatus: number | null,
    message: string,
  ) {
    super(message);
    this.name = 'GoogleApiError';
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
  } else if (err instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION', message: 'invalid request', details: err.issues } });
  } else if (err instanceof NotFoundError) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: err.message } });
  } else if (err instanceof NoRouteError) {
    res.status(422).json({
      error: { code: 'NO_ROUTE', message: err.message, details: { fromIndex: err.fromIndex, toIndex: err.toIndex } },
    });
  } else if (err instanceof GoogleApiError) {
    res.status(502).json({ error: { code: 'GOOGLE_API', message: err.message, details: { api: err.api, httpStatus: err.httpStatus } } });
  } else if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'VALIDATION', message: 'request body is not valid JSON' } });
  } else {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'unexpected error' } });
  }
};
