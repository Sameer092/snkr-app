import { z } from 'zod';
import { ValidationError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.slice(1).join('.'),
      message: issue.message,
      received: issue.received,
    }));
    logger.warn(`Validation failed on ${req.method} ${req.path}: ${JSON.stringify(errors)}`);
    throw new ValidationError(errors);
  }

  req.body = result.data.body || req.body;
  req.query = result.data.query || req.query;
  req.params = result.data.params || req.params;
  next();
};

export const schemas = {
  register: z.object({
    body: z.object({
      name: z.string().min(2).max(50),
      email: z.string().email(),
      password: z.string().min(8).regex(/^(?=.*[A-Za-z])(?=.*\d)/,'Password must contain letters and numbers'),
    }),
  }),

  login: z.object({
    body: z.object({
      email: z.string().email(),
      password: z.string().min(1),
    }),
  }),

  createProduct: z.object({
    body: z.object({
      title: z.string().min(3).max(200),
      description: z.string().min(10),
      brand: z.string().min(1),
      category: z.enum(['running', 'basketball', 'lifestyle', 'training', 'skate', 'limited', 'collaboration']),
      price: z.number().positive(),
      salePrice: z.number().positive().optional(),
      gender: z.enum(['men', 'women', 'unisex', 'kids']).optional(),
    }),
  }),

  addToCart: z.object({
    body: z.object({
      productId: z.string().length(24),
      size: z.string().min(1),
      quantity: z.number().int().min(1).max(10),
      colorway: z.string().optional(),
    }),
  }),

  createOrder: z.object({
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
  }),
};
