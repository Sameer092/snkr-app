import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

// A value copied from a template ("your_api_key", "sk_test_your_key") counts as not set.
const PLACEHOLDER = /(^|_)your(_|$)|changeme|^disabled$/i;

export const optional = (value) => {
  const v = typeof value === 'string' ? value.trim() : value;
  if (!v || PLACEHOLDER.test(v)) return undefined;
  return v;
};

const secret = (name) =>
  z
    .string({ required_error: `${name} is required` })
    .min(32, `${name} must be at least 32 characters`);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5001),
    MONGO_URI: z.string().min(1).default('mongodb://localhost:27017/sneakers_db'),
    JWT_ACCESS_SECRET: secret('JWT_ACCESS_SECRET'),
    JWT_REFRESH_SECRET: secret('JWT_REFRESH_SECRET'),
    JWT_ACCESS_EXPIRES: z.string().default('15m'),
    JWT_REFRESH_EXPIRES: z.string().default('7d'),
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().int().positive().default(6379),
    CLIENT_URL: z.string().default('http://localhost:8081'),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
    TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  })
  .refine((e) => e.JWT_ACCESS_SECRET !== e.JWT_REFRESH_SECRET, {
    message: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different',
    path: ['JWT_REFRESH_SECRET'],
  })
  // A template secret is public knowledge: anyone could sign a valid admin token with it.
  .refine(
    (e) =>
      e.NODE_ENV !== 'production' ||
      (!PLACEHOLDER.test(e.JWT_ACCESS_SECRET) && !PLACEHOLDER.test(e.JWT_REFRESH_SECRET)),
    { message: 'JWT secrets are still the placeholder values; generate real ones for production' },
  );

export const loadConfig = (source = process.env) => {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  - ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}\nSee backend/.env.example.`);
  }
  const env = parsed.data;

  if (PLACEHOLDER.test(env.JWT_ACCESS_SECRET) || PLACEHOLDER.test(env.JWT_REFRESH_SECRET)) {
    console.warn('WARNING: JWT secrets are placeholder values. Fine for local development only.');
  }

  return {
    env: env.NODE_ENV,
    port: env.PORT,

    mongo: { uri: env.MONGO_URI },

    jwt: {
      accessSecret: env.JWT_ACCESS_SECRET,
      refreshSecret: env.JWT_REFRESH_SECRET,
      accessExpires: env.JWT_ACCESS_EXPIRES,
      refreshExpires: env.JWT_REFRESH_EXPIRES,
      algorithm: 'HS256',
    },

    redis: {
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      password: optional(source.REDIS_PASSWORD),
    },

    cloudinary: {
      cloudName: optional(source.CLOUDINARY_CLOUD_NAME),
      apiKey: optional(source.CLOUDINARY_API_KEY),
      apiSecret: optional(source.CLOUDINARY_API_SECRET),
    },

    firebase: {
      projectId: optional(source.FIREBASE_PROJECT_ID),
      privateKey: optional(source.FIREBASE_PRIVATE_KEY)?.replace(/\\n/g, '\n'),
      clientEmail: optional(source.FIREBASE_CLIENT_EMAIL),
    },

    stripe: {
      secretKey: optional(source.STRIPE_SECRET_KEY),
      webhookSecret: optional(source.STRIPE_WEBHOOK_SECRET),
    },

    resend: {
      apiKey: optional(source.RESEND_API_KEY),
      fromEmail: optional(source.FROM_EMAIL) || 'noreply@example.com',
    },

    google: {
      clientId: optional(source.GOOGLE_CLIENT_ID),
    },

    clientUrl: env.CLIENT_URL,
    trustProxy: env.TRUST_PROXY,

    rateLimit: {
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX,
    },
  };
};

let loaded;
try {
  loaded = loadConfig();
} catch (err) {
  // Fail fast with a readable message instead of a stack trace deep inside a request.
  console.error(err.message);
  process.exit(1);
}

export const config = loaded;
