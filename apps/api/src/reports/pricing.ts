import { z } from 'zod';

export const pricingSchema = z.object({
  currency: z.string(),
  checkedAt: z.string(),
  source: z.string(),
  skus: z.record(z.string(), z.object({ pricePer1000: z.number().nonnegative(), freePerMonth: z.number().int().nonnegative() })),
});
export type Pricing = z.infer<typeof pricingSchema>;
