import { z } from 'zod';
import { email, password } from '../../utils/schemas.js';

export const register = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(50),
      email,
      password,
    })
    .strict(),
});

export const login = z.object({
  body: z.object({ email, password: z.string().min(1).max(128) }).strict(),
});

export const googleAuth = z.object({
  body: z.object({ idToken: z.string().min(1).max(4096) }).strict(),
});

// The refresh token may also arrive in the httpOnly cookie, so the body field is optional.
export const refreshToken = z.object({
  body: z.object({ refreshToken: z.string().min(1).max(2048).optional() }).strict(),
});

// The app also sends its push token so this device stops receiving the account's notifications.
export const logout = z.object({
  body: z
    .object({
      refreshToken: z.string().min(1).max(2048).optional(),
      pushToken: z.string().min(10).max(4096).optional(),
    })
    .strict(),
});

export const forgotPassword = z.object({
  body: z.object({ email }).strict(),
});

export const resetPassword = z.object({
  body: z.object({ token: z.string().regex(/^[0-9a-f]{64}$/, 'Invalid reset code'), password }).strict(),
});

export const updateProfile = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(50).optional(),
      phone: z.string().trim().regex(/^\+?[0-9 ()-]{6,20}$/, 'Invalid phone number').optional(),
    })
    .strict()
    .refine((b) => Object.keys(b).length > 0, 'Nothing to update'),
});

// Password is required for accounts that have one; Google-only accounts confirm in the app.
export const deleteAccount = z.object({
  body: z.object({ password: z.string().min(1).max(128).optional() }).strict(),
});

export const notificationPreferences = z.object({
  body: z
    .object({
      orderUpdates: z.boolean().optional(),
      promotions: z.boolean().optional(),
      newArrivals: z.boolean().optional(),
      priceDrops: z.boolean().optional(),
    })
    .strict()
    .refine((b) => Object.keys(b).length > 0, 'Nothing to update'),
});

export const pushToken = z.object({
  body: z.object({ token: z.string().min(10).max(4096) }).strict(),
});
