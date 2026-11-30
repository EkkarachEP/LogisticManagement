import { Router } from 'express';
import { z } from 'zod';
import type { AppContext } from '../context';

const autocompleteBody = z.object({
  input: z.string().trim().min(1).max(200),
  sessionToken: z.string().min(1).max(100),
});
const detailsQuery = z.object({ sessionToken: z.string().min(1).max(100) });
const reverseQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

/** Places/Geocoding go through the backend so the key stays server-side and every call is logged. */
export function placesRouter(ctx: AppContext) {
  const r = Router();

  r.post('/places/autocomplete', async (req, res) => {
    const { input, sessionToken } = autocompleteBody.parse(req.body);
    res.json(await ctx.google.autocomplete(input, sessionToken));
  });

  r.get('/places/:placeId', async (req, res) => {
    const { sessionToken } = detailsQuery.parse(req.query);
    res.json(await ctx.google.placeDetails(String(req.params.placeId), sessionToken));
  });

  r.get('/geocode/reverse', async (req, res) => {
    const { lat, lng } = reverseQuery.parse(req.query);
    res.json({ result: await ctx.google.reverseGeocode(lat, lng) });
  });

  return r;
}
