import { z } from 'zod';

export const addToCart = z.object({
  body: z.object({
    productId: z.string().length(24),
    size: z.string().min(1),
    quantity: z.number().int().min(1).max(10),
    colorway: z.string().optional(),
  }),
});
