import { z } from 'zod';
import { objectId, idParam } from '../../utils/schemas.js';

export const addToCart = z.object({
  body: z
    .object({
      productId: objectId,
      size: z.string().min(1).max(10),
      quantity: z.number().int().min(1).max(10).default(1),
      colorway: z.string().max(60).optional(),
    })
    .strict(),
});

export const updateCartItem = z.object({
  params: idParam('itemId'),
  body: z.object({ quantity: z.number().int().min(0).max(10) }).strict(),
});

export const itemParam = z.object({ params: idParam('itemId') });

export const applyCoupon = z.object({
  body: z.object({ couponCode: z.string().trim().min(1).max(40) }).strict(),
});
