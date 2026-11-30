import type { RequestHandler } from 'express';

/**
 * Fixed one-minute window per client IP, in memory (single process, see A5).
 * Guards the endpoints that spend Google money; budget alerts only email, they do not stop calls.
 */
export function rateLimit(perMinute: number, now: () => number = Date.now): RequestHandler {
  const windows = new Map<string, { start: number; count: number }>();
  return (req, res, next) => {
    const key = req.ip ?? 'unknown';
    const t = now();
    const w = windows.get(key);
    if (!w || t - w.start >= 60_000) {
      windows.set(key, { start: t, count: 1 });
      if (windows.size > 10_000) windows.clear();
      return next();
    }
    if (w.count >= perMinute) {
      res.setHeader('Retry-After', String(Math.ceil((w.start + 60_000 - t) / 1000)));
      return void res.status(429).json({ error: { code: 'RATE_LIMITED', message: `too many requests: limit ${perMinute} per minute` } });
    }
    w.count++;
    next();
  };
}
