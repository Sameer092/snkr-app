import { OAuth2Client } from 'google-auth-library';
import { User } from '../models/User.js';
import { tokenService } from '../services/tokenService.js';
import { emailService } from '../services/emailService.js';
import { stripeService } from '../services/stripeService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError, UnauthorizedError, ConflictError, NotFoundError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { config } from '../config/index.js';

const googleClient = new OAuth2Client(config.google.clientId);

const issueTokens = async (res, user) => {
  const accessToken = tokenService.generateAccessToken(user._id, user.role);
  const refreshToken = tokenService.generateRefreshToken(user._id);

  await User.findByIdAndUpdate(user._id, {
    $push: { refreshTokens: refreshToken },
    lastLoginAt: new Date(),
  });

  tokenService.setRefreshTokenCookie(res, refreshToken);
  return { accessToken, refreshToken };
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw new ConflictError('Email already registered');

  const stripeCustomer = await stripeService.createCustomer(email, name).catch(() => null);

  const user = await User.create({
    name,
    email,
    password,
    stripeCustomerId: stripeCustomer?.id,
  });

  await emailService.sendWelcome(email, name);

  const { accessToken, refreshToken } = await issueTokens(res, user);

  ApiResponse.created(res, {
    user: user.toSafeObject(),
    accessToken,
    refreshToken,
  }, 'Registration successful');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email, authProvider: 'local' }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!user.isActive) throw new UnauthorizedError('Account deactivated');

  const { accessToken, refreshToken } = await issueTokens(res, user);

  ApiResponse.success(res, {
    user: user.toSafeObject(),
    accessToken,
    refreshToken,
  }, 'Login successful');
});

export const googleAuth = asyncHandler(async (req, res) => {
  const { idToken } = req.body;

  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: config.google.clientId,
  });
  const { email, name, picture, sub: googleId } = ticket.getPayload();

  let user = await User.findOne({ $or: [{ googleId }, { email }] });

  if (!user) {
    const stripeCustomer = await stripeService.createCustomer(email, name).catch(() => null);
    user = await User.create({
      name,
      email,
      googleId,
      avatar: { url: picture },
      authProvider: 'google',
      isEmailVerified: true,
      stripeCustomerId: stripeCustomer?.id,
    });
    await emailService.sendWelcome(email, name);
  } else if (!user.googleId) {
    user.googleId = googleId;
    user.authProvider = 'google';
    if (!user.avatar?.url) user.avatar = { url: picture };
    await user.save();
  }

  const { accessToken, refreshToken } = await issueTokens(res, user);

  ApiResponse.success(res, {
    user: user.toSafeObject(),
    accessToken,
    refreshToken,
  });
});

export const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken || req.body.refreshToken;
  if (!token) throw new UnauthorizedError('Refresh token required');

  let decoded;
  try {
    decoded = tokenService.verifyRefreshToken(token);
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.userId).select('+refreshTokens');
  if (!user || !user.refreshTokens.includes(token)) {
    throw new UnauthorizedError('Refresh token revoked');
  }

  // Rotate refresh token
  user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
  const newRefreshToken = tokenService.generateRefreshToken(user._id);
  user.refreshTokens.push(newRefreshToken);
  await user.save();

  const accessToken = tokenService.generateAccessToken(user._id, user.role);
  tokenService.setRefreshTokenCookie(res, newRefreshToken);

  ApiResponse.success(res, { accessToken, refreshToken: newRefreshToken });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken || req.body.refreshToken;

  if (token) {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { refreshTokens: token },
    });
    tokenService.clearRefreshTokenCookie(res);
  }

  ApiResponse.success(res, null, 'Logged out successfully');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email, authProvider: 'local' });

  // Always return success to prevent user enumeration
  if (user) {
    const token = tokenService.generateRandomToken();
    user.passwordResetToken = tokenService.hashToken(token);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${config.clientUrl}/reset-password?token=${token}`;
    await emailService.sendPasswordReset(email, resetUrl);
  }

  ApiResponse.success(res, null, 'If that email exists, a reset link has been sent');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashed = tokenService.hashToken(token);

  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) throw new ApiError(400, 'Invalid or expired reset token');

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokens = [];
  await user.save();

  tokenService.clearRefreshTokenCookie(res);
  ApiResponse.success(res, null, 'Password reset successful');
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('wishlist', 'title images price salePrice');
  ApiResponse.success(res, { user: user.toSafeObject() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { name, phone } },
    { new: true, runValidators: true },
  );
  ApiResponse.success(res, { user: user.toSafeObject() }, 'Profile updated');
});
