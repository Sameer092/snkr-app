import { z } from 'zod';

export const register = z.object({
  body: z.object({
    name: z.string().min(2).max(50),
    email: z.string().email(),
    password: z.string().min(8).regex(/^(?=.*[A-Za-z])(?=.*\d)/, 'Password must contain letters and numbers'),
  }),
});

export const login = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});
