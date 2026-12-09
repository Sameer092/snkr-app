import { z } from 'zod';

export const createProduct = z.object({
  body: z.object({
    title: z.string().min(3).max(200),
    description: z.string().min(10),
    brand: z.string().min(1),
    category: z.enum(['running', 'basketball', 'lifestyle', 'training', 'skate', 'limited', 'collaboration']),
    price: z.number().positive(),
    salePrice: z.number().positive().optional(),
    gender: z.enum(['men', 'women', 'unisex', 'kids']).optional(),
  }),
});
