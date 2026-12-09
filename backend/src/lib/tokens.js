import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config/index.js';

export const tokenService = {
  generateAccessToken(userId, role) {
    return jwt.sign({ userId, role }, config.jwt.accessSecret, {
      expiresIn: config.jwt.accessExpires,
    });
  },

  generateRefreshToken(userId) {
    return jwt.sign({ userId }, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpires,
    });
  },

  verifyAccessToken(token) {
    return jwt.verify(token, config.jwt.accessSecret);
  },

  verifyRefreshToken(token) {
    return jwt.verify(token, config.jwt.refreshSecret);
  },

  generateRandomToken() {
    return crypto.randomBytes(32).toString('hex');
  },

  hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  },

  setRefreshTokenCookie(res, token) {
    res.cookie('refreshToken', token, {
      httpOnly: true,
      secure: config.env === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  },

  clearRefreshTokenCookie(res) {
    res.clearCookie('refreshToken');
  },
};
