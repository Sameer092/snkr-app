import { Router } from 'express';
import {
  register, login, googleAuth, refreshToken, logout,
  forgotPassword, resetPassword, getMe, updateProfile,
} from './auth.controller.js';
import * as schemas from './auth.validators.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { authLimiter, refreshLimiter } from '../../middleware/rateLimiter.js';

const router = Router();

router.post('/register', authLimiter, validate(schemas.register), register);
router.post('/login', authLimiter, validate(schemas.login), login);
router.post('/google', authLimiter, validate(schemas.googleAuth), googleAuth);
router.post('/refresh-token', refreshLimiter, validate(schemas.refreshToken), refreshToken);
router.post('/logout', authenticate, validate(schemas.logout), logout);
router.post('/forgot-password', authLimiter, validate(schemas.forgotPassword), forgotPassword);
router.post('/reset-password', authLimiter, validate(schemas.resetPassword), resetPassword);
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, validate(schemas.updateProfile), updateProfile);

export default router;
