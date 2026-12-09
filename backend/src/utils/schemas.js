import { z } from 'zod';

// Shared building blocks for request validators.

export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/^(?=.*[A-Za-z])(?=.*\d)/, 'Password must contain letters and numbers');

export const email = z.string().trim().toLowerCase().email().max(254);

// Query strings arrive as text, so numbers are coerced. Every list route gets a hard page-size cap.
export const pagination = (maxLimit = 50, defaultLimit = 20) => ({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(maxLimit).default(defaultLimit),
});

// "a,b,c" -> ['a','b','c']; rejects arrays and objects (?brand[]=x, ?brand[$ne]=x).
export const csv = z
  .string()
  .max(500)
  .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean));

export const idParam = (name = 'id') => z.object({ [name]: objectId });
