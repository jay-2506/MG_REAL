const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { User, RefreshToken, AuditLog } = require('../models');
const { ROLES, ADMIN_ROLES } = require('../constants/roles');
const HTTP_STATUS = require('../constants/httpStatus');
const ApiError = require('../utils/ApiError');
const { env } = require('../config/env');
const {
  hashToken,
  signAccessToken,
  createRefreshSession,
} = require('./tokenService');

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

async function registerCustomer({ fullName, email, phone, password, marketingConsent }) {
  const normalizedEmail = email.toLowerCase().trim();

  // Never permit registering with the reserved single-admin email
  if (
    env.SINGLE_ADMIN_EMAIL &&
    normalizedEmail === env.SINGLE_ADMIN_EMAIL.toLowerCase().trim()
  ) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      'An account with this email already exists.',
      'EMAIL_IN_USE'
    );
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      'An account with this email already exists.',
      'EMAIL_IN_USE'
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = await User.create({
    fullName,
    email: normalizedEmail,
    phone,
    passwordHash,
    role: ROLES.CUSTOMER, // Public registration is always customer-only
    privacyConsentAcceptedAt: new Date(),
    marketingConsent: Boolean(marketingConsent),
    marketingConsentUpdatedAt: marketingConsent ? new Date() : null,
  });

  return user;
}

async function loginUser({ email, password, scope = 'web', ipAddress, userAgent }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail, isArchived: false }).select(
    '+passwordHash +failedLoginAttempts +lockUntil'
  );

  if (!user) {
    throw new ApiError(
      HTTP_STATUS.NOT_FOUND,
      'No user found with these credentials. Please sign up first.',
      'USER_NOT_FOUND'
    );
  }

  if (scope === 'admin') {
    const designatedEmail = String(env.SINGLE_ADMIN_EMAIL || '').toLowerCase().trim();
    if (!ADMIN_ROLES.includes(user.role) || user.email.toLowerCase().trim() !== designatedEmail) {
      await AuditLog.create({
        actorId: user._id,
        actorRole: user.role,
        action: 'ADMIN_ACCESS_DENIED',
        targetModel: 'User',
        targetId: String(user._id),
        ipAddress,
        userAgent: String(userAgent || '').slice(0, 300),
      });
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Access denied. Only the designated MG REALTY administrator may access /admin.',
        'SINGLE_ADMIN_ONLY'
      );
    }
  }

  if (user.status !== 'active') {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'This account is currently inactive. Contact advisory support.',
      'ACCOUNT_INACTIVE'
    );
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new ApiError(
      HTTP_STATUS.LOCKED,
      'Account temporarily locked due to repeated failed attempts. Please try again in 15 minutes.',
      'ACCOUNT_LOCKED'
    );
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    const nextAttempts = (user.failedLoginAttempts || 0) + 1;
    const updates = { failedLoginAttempts: nextAttempts };
    if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
      updates.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
    }
    await User.updateOne({ _id: user._id }, { $set: updates });

    if (scope === 'admin') {
      await AuditLog.create({
        actorId: user._id,
        actorRole: user.role,
        action: 'ADMIN_LOGIN_FAILED',
        targetModel: 'User',
        targetId: String(user._id),
        metadata: { attempts: nextAttempts },
        ipAddress,
        userAgent: String(userAgent || '').slice(0, 300),
      });
    }

    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Invalid email or password.',
      'INVALID_CREDENTIALS'
    );
  }

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        failedLoginAttempts: 0,
        lockUntil: null,
        lastLoginAt: new Date(),
      },
    }
  );

  const accessToken = signAccessToken(user, scope);
  const refreshSession = await createRefreshSession({ user, ipAddress, userAgent });

  if ([ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(user.role)) {
    await AuditLog.create({
      actorId: user._id,
      actorRole: user.role,
      action: 'ADMIN_LOGIN',
      targetModel: 'User',
      targetId: String(user._id),
      ipAddress,
      userAgent: String(userAgent || '').slice(0, 300),
    });
  }

  return { user, accessToken, refreshSession };
}

async function rotateRefreshToken({ rawRefreshToken, scope = 'web', ipAddress, userAgent }) {
  if (!rawRefreshToken) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh token missing.', 'REFRESH_MISSING');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await RefreshToken.findOne({ tokenHash });

  if (!stored) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid refresh session.', 'REFRESH_INVALID');
  }

  // Reuse detection: if token was already revoked, revoke entire family
  if (stored.revokedAt) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'TOKEN_REUSE_DETECTED' } }
    );
    await AuditLog.create({
      actorId: stored.userId,
      actorRole: 'system',
      action: 'REFRESH_TOKEN_REUSE_DETECTED',
      targetModel: 'RefreshToken',
      targetId: stored.familyId,
      ipAddress,
      userAgent: String(userAgent || '').slice(0, 300),
    });
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Session invalidated for security. Please sign in again.',
      'REFRESH_REUSE'
    );
  }

  if (stored.expiresAt <= new Date()) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Session expired.', 'REFRESH_EXPIRED');
  }

  const user = await User.findById(stored.userId);
  if (!user || user.status !== 'active' || user.isArchived) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User session unavailable.', 'USER_UNAVAILABLE');
  }

  const nextRefresh = await createRefreshSession({
    user,
    familyId: stored.familyId,
    ipAddress,
    userAgent,
  });

  stored.revokedAt = new Date();
  stored.revokedReason = 'ROTATED';
  stored.replacedByTokenHash = nextRefresh.tokenHash;
  await stored.save();

  const accessToken = signAccessToken(user, scope);
  return { user, accessToken, refreshSession: nextRefresh };
}

async function revokeSession(rawRefreshToken) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  const stored = await RefreshToken.findOne({ tokenHash });
  if (stored) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'USER_LOGOUT' } }
    );
  }
}

async function generatePasswordResetToken(email) {
  const user = await User.findOne({ email: email.toLowerCase().trim(), isArchived: false });
  if (!user) return null;

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetTokenHash = hashToken(rawToken);
  user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  return { user, rawToken };
}

async function resetPasswordWithToken({ rawToken, newPassword }) {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
    isArchived: false,
  }).select('+passwordHash');

  if (!user) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Password reset token is invalid or has expired.',
      'INVALID_RESET_TOKEN'
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  user.passwordChangedAt = new Date();
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'PASSWORD_RESET' } }
  );

  return user;
}

module.exports = {
  registerCustomer,
  loginUser,
  rotateRefreshToken,
  revokeSession,
  generatePasswordResetToken,
  resetPasswordWithToken,
};
