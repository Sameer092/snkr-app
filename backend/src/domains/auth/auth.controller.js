import { OAuth2Client } from 'google-auth-library';
import { User } from './auth.model.js';
import { Cart } from '../cart/cart.model.js';
import { Product } from '../products/products.model.js';
import { tokenService } from '../../lib/tokens.js';
import { emailService } from '../../lib/email.js';
import { stripeService } from '../../lib/stripe.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError, UnauthorizedError, ConflictError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { config } from '../../config/index.js';

const googleClient = new OAuth2Client(config.google.clientId);

// One entry per signed-in device. Older sessions fall off the end.
const MAX_SESSIONS = 5;

const issueTokens = async (res, user) => {
  const accessToken = tokenService.generateAccessToken(user._id, user.role);
  const refreshToken = tokenService.generateRefreshToken(user._id);

  // Only a hash is stored, so a database leak does not hand out working sessions.
  await User.findByIdAndUpdate(user._id, {
    $push: { refreshTokens: { $each: [tokenService.hashToken(refreshToken)], $slice: -MAX_SESSIONS } },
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
  if (!config.google.clientId) throw new ApiError(503, 'Google sign-in is not configured');

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: config.google.clientId });
    payload = ticket.getPayload();
  } catch {
    throw new UnauthorizedError('Invalid Google token');
  }
  const { email, name, picture, sub: googleId, email_verified: emailVerified } = payload;

  // Linking by email is only safe when Google has confirmed the address belongs to this person.
  if (!email || !emailVerified) throw new UnauthorizedError('Google account email is not verified');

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

  const hashed = tokenService.hashToken(token);
  const user = await User.findById(decoded.userId).select('+refreshTokens');
  if (!user || !user.isActive || !user.refreshTokens.includes(hashed)) {
    throw new UnauthorizedError('Refresh token revoked');
  }

  // Rotate: the old token stops working as soon as the new one is issued.
  const newRefreshToken = tokenService.generateRefreshToken(user._id);
  user.refreshTokens = [
    ...user.refreshTokens.filter((t) => t !== hashed),
    tokenService.hashToken(newRefreshToken),
  ].slice(-MAX_SESSIONS);
  await user.save();

  const accessToken = tokenService.generateAccessToken(user._id, user.role);
  tokenService.setRefreshTokenCookie(res, newRefreshToken);

  ApiResponse.success(res, { accessToken, refreshToken: newRefreshToken });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken || req.body.refreshToken;

  if (token) {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { refreshTokens: tokenService.hashToken(token) },
    });
    tokenService.clearRefreshTokenCookie(res);
  }
  if (req.body.pushToken) {
    await User.updateOne({ _id: req.user._id }, { $pull: { fcmTokens: req.body.pushToken } });
  }

  ApiResponse.success(res, null, 'Logged out successfully');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email, authProvider: 'local' });

  if (user) {
    const token = tokenService.generateRandomToken();
    user.passwordResetToken = tokenService.hashToken(token);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    // There is no web client to link to; the user pastes this code into the app.
    await emailService.sendPasswordReset(email, token);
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
  const user = await User.findById(req.user._id);
  ApiResponse.success(res, { user: user.toSafeObject() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  // req.body holds only the fields the validator allows (name, phone).
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: req.body },
    { new: true, runValidators: true },
  );
  ApiResponse.success(res, { user: user.toSafeObject() }, 'Profile updated');
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');

  if (user.password) {
    const ok = req.body.password && (await user.comparePassword(req.body.password));
    if (!ok) throw new UnauthorizedError('Password is incorrect');
  }

  // Personal data goes: the account, its cart, its reviews. Orders stay as business
  // records but no longer point at a user document.
  await Cart.deleteOne({ user: user._id });
  await Product.updateMany({ 'reviews.user': user._id }, { $pull: { reviews: { user: user._id } } });
  await User.deleteOne({ _id: user._id });

  tokenService.clearRefreshTokenCookie(res);
  ApiResponse.success(res, null, 'Account deleted');
});

export const updateNotificationPreferences = asyncHandler(async (req, res) => {
  // Only the switches that were sent change; the others keep their value.
  const $set = Object.fromEntries(
    Object.entries(req.body).map(([key, value]) => [`notificationPreferences.${key}`, value]),
  );
  const user = await User.findByIdAndUpdate(req.user._id, { $set }, { new: true });
  ApiResponse.success(res, { user: user.toSafeObject() }, 'Preferences saved');
});

const MAX_DEVICES = 10;

export const addPushToken = asyncHandler(async (req, res) => {
  const { token } = req.body;
  // A phone belongs to whoever is signed in on it now: take the token away from any other account.
  await User.updateMany({ _id: { $ne: req.user._id }, fcmTokens: token }, { $pull: { fcmTokens: token } });
  await User.updateOne({ _id: req.user._id }, { $pull: { fcmTokens: token } });
  await User.updateOne({ _id: req.user._id }, { $push: { fcmTokens: { $each: [token], $slice: -MAX_DEVICES } } });
  ApiResponse.success(res, null, 'Device registered');
});

export const removePushToken = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { fcmTokens: req.body.token } });
  ApiResponse.success(res, null, 'Device removed');
});
