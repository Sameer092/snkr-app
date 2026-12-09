import { Router } from 'express';
import {
  register, login, googleAuth, refreshToken, logout,
  forgotPassword, resetPassword, getMe, updateProfile,
} from './auth.controller.js';
import * as schemas from './auth.validators.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { authLimiter } from '../../middleware/rateLimiter.js';

const router = Router();

router.post('/register', authLimiter, validate(schemas.register), register);
router.post('/login', authLimiter, validate(schemas.login), login);
router.post('/google', authLimiter, googleAuth);
router.post('/refresh-token', refreshToken);
router.post('/logout', authenticate, logout);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, updateProfile);

export default router;
