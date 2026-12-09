import { z } from 'zod';

export const createOrder = z.object({
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().min(2),
      line1: z.string().min(5),
      city: z.string().min(1),
      state: z.string().min(1),
      country: z.string().min(2),
      postalCode: z.string().min(3),
    }),
    paymentMethod: z.enum(['stripe', 'apple_pay', 'google_pay', 'cod']),
    couponCode: z.string().optional(),
  }),
});
