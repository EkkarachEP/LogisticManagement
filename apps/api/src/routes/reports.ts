import { Router } from 'express';
import { z } from 'zod';
import type { AppContext } from '../context';
import { googleApiSchema, type GoogleApiCall } from '../domain/schemas';
import { buildUsageReport } from '../reports/usage';
import { notFound } from '../http/errors';

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must be YYYY-MM');
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD');

const listQuery = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  tripId: z.coerce.number().int().positive().optional(),
  api: googleApiSchema.optional(),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

export function reportsRouter(ctx: AppContext) {
  const r = Router();

  r.get('/reports/google-usage', async (req, res) => {
    const month = monthSchema.parse(req.query.month ?? ctx.now().toISOString().slice(0, 7));
    const calls = await ctx.googleLog.readMonth(month);
    res.json(buildUsageReport(month, calls, ctx.pricing));
  });

  r.get('/google-calls', async (req, res) => {
    const q = listQuery.parse(req.query);
    const to = q.to ?? ctx.now().toISOString().slice(0, 10);
    const from = q.from ?? `${to.slice(0, 7)}-01`;
    const calls: GoogleApiCall[] = [];
    for (const month of await ctx.googleLog.months()) {
      if (month < from.slice(0, 7) || month > to.slice(0, 7)) continue;
      calls.push(...(await ctx.googleLog.readMonth(month)));
    }
    const items = calls
      .filter((c) => c.calledAt.slice(0, 10) >= from && c.calledAt.slice(0, 10) <= to)
      .filter((c) => (q.tripId ? c.tripId === q.tripId : true))
      .filter((c) => (q.api ? c.api === q.api : true))
      .sort((a, b) => b.calledAt.localeCompare(a.calledAt))
      .slice(0, q.limit)
      .map(({ requestBody: _req, responseBody: _res, ...summary }) => summary);
    res.json({ from, to, items });
  });

  r.get('/google-calls/:id', async (req, res) => {
    for (const month of (await ctx.googleLog.months()).reverse()) {
      const found = (await ctx.googleLog.readMonth(month)).find((c) => c.id === req.params.id);
      if (found) return void res.json(found);
    }
    throw notFound('google call');
  });

  return r;
}
