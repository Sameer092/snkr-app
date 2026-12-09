import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config/index.js';

export const tokenService = {
  generateAccessToken(userId, role) {
    return jwt.sign({ userId, role }, config.jwt.accessSecret, {
      algorithm: config.jwt.algorithm,
      expiresIn: config.jwt.accessExpires,
    });
  },

  generateRefreshToken(userId) {
    // jti makes two tokens issued in the same second different, so rotation always changes the hash.
    return jwt.sign({ userId, jti: crypto.randomUUID() }, config.jwt.refreshSecret, {
      algorithm: config.jwt.algorithm,
      expiresIn: config.jwt.refreshExpires,
    });
  },

  verifyAccessToken(token) {
    return jwt.verify(token, config.jwt.accessSecret, { algorithms: [config.jwt.algorithm] });
  },

  verifyRefreshToken(token) {
    return jwt.verify(token, config.jwt.refreshSecret, { algorithms: [config.jwt.algorithm] });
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
