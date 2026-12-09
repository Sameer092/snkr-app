import { z } from 'zod';
import { idParam, pagination } from '../../utils/schemas.js';
import { ORDER_STATUSES } from './orders.model.js';

export const createOrder = z.object({
  body: z
    .object({
      shippingAddress: z
        .object({
          fullName: z.string().trim().min(2).max(100),
          phone: z.string().trim().max(30).optional(),
          line1: z.string().trim().min(5).max(200),
          line2: z.string().trim().max(200).optional(),
          city: z.string().trim().min(1).max(100),
          state: z.string().trim().min(1).max(100),
          country: z.string().trim().min(2).max(60),
          postalCode: z.string().trim().min(3).max(20),
        })
        .strict(),
      // Apple Pay and Google Pay have no server flow yet; accepting them created orders nobody could pay.
      paymentMethod: z.enum(['stripe', 'cod']),
      couponCode: z.string().trim().min(1).max(40).optional(),
    })
    .strict(),
});

export const myOrders = z.object({
  query: z.object(pagination(50, 10)).strict(),
});

export const allOrders = z.object({
  query: z.object({ ...pagination(100, 20), status: z.enum(ORDER_STATUSES).optional() }).strict(),
});

export const orderParam = z.object({ params: idParam() });

export const cancelOrder = z.object({
  params: idParam(),
  body: z.object({ reason: z.string().trim().max(300).optional() }).strict(),
});

export const updateOrderStatus = z.object({
  params: idParam(),
  body: z
    .object({
      status: z.enum(ORDER_STATUSES),
      trackingNumber: z.string().trim().max(60).optional(),
      carrier: z.string().trim().max(60).optional(),
      description: z.string().trim().max(300).optional(),
    })
    .strict(),
});
