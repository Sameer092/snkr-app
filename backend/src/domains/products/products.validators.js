import { z } from 'zod';
import { csv, idParam, pagination } from '../../utils/schemas.js';

export const CATEGORIES = ['running', 'basketball', 'lifestyle', 'training', 'skate', 'limited', 'collaboration'];
export const GENDERS = ['men', 'women', 'unisex', 'kids'];
const SORTS = ['newest', 'price_asc', 'price_desc', 'popular', 'rating', 'featured'];

const filters = {
  sortBy: z.enum(SORTS).default('newest'),
  brand: csv.optional(),
  category: csv.optional(),
  gender: csv.optional(),
  sizes: csv.optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  isFeatured: z.enum(['true', 'false']).optional(),
  isLimited: z.enum(['true', 'false']).optional(),
};

export const listProducts = z.object({
  query: z.object({ ...pagination(50), ...filters, search: z.string().trim().max(100).optional() }).strict(),
});

export const searchProducts = z.object({
  query: z.object({ ...pagination(50), ...filters, q: z.string().trim().max(100).optional() }).strict(),
});

// Accepts a 24-char id or a slug.
export const productParam = z.object({
  params: z.object({ id: z.string().regex(/^[a-zA-Z0-9-]{1,200}$/, 'Invalid product id') }),
});

// Multipart forms send everything as text, so numbers and booleans are coerced.
const bool = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());

const variant = z
  .object({
    size: z.string().min(1).max(10),
    colorway: z.string().max(60).optional(),
    sku: z.string().max(60).optional(),
    stock: z.coerce.number().int().min(0).max(100000),
    price: z.coerce.number().min(0).optional(),
  })
  .strict();

const image = z
  .object({
    url: z.string().url().startsWith('https://', 'Image URL must use https'),
    alt: z.string().max(200).optional(),
    isPrimary: bool.optional(),
  })
  .strict();

const productFields = {
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(5000),
  brand: z.string().trim().min(1).max(60),
  category: z.enum(CATEGORIES),
  gender: z.enum(GENDERS),
  price: z.coerce.number().positive().max(1000000),
  salePrice: z.coerce.number().positive().max(1000000).nullable(),
  saleEndsAt: z.coerce.date().nullable(),
  styleCode: z.string().max(60),
  tags: z.array(z.string().max(40)).max(20),
  variants: z.array(variant).max(60),
  images: z.array(image).max(10),
  isFeatured: bool,
  isLimitedEdition: bool,
  isActive: bool,
};

const required = ['title', 'description', 'brand', 'category', 'price'];
const base = z.object(productFields).strict();

export const createProduct = z.object({
  body: base.partial().required(Object.fromEntries(required.map((k) => [k, true]))),
});

export const updateProduct = z.object({
  params: idParam(),
  body: base.partial().refine((b) => Object.keys(b).length > 0, 'Nothing to update'),
});

export const deleteProduct = z.object({ params: idParam() });

export const addReview = z.object({
  params: idParam(),
  body: z
    .object({
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(1).max(1000),
    })
    .strict(),
});
