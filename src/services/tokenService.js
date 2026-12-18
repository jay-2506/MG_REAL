const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { RefreshToken } = require('../models');
const { env } = require('../config/env');
const { issueCsrfCookie } = require('../middlewares/csrfProtection');

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function signAccessToken(user, scope = 'web') {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      email: user.email,
      scope,
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}

async function createRefreshSession({ user, familyId = null, ipAddress = '', userAgent = '' }) {
  const rawRefreshToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawRefreshToken);
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);
  const resolvedFamilyId = familyId || crypto.randomBytes(16).toString('hex');

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId: resolvedFamilyId,
    expiresAt,
    ipAddress,
    userAgent: String(userAgent || '').slice(0, 300),
  });

  return { rawRefreshToken, tokenHash, familyId: resolvedFamilyId, expiresAt };
}

function getCookieNames(scope = 'web') {
  return scope === 'admin'
    ? { access: 'mg_admin_access', refresh: 'mg_admin_refresh' }
    : { access: 'mg_access', refresh: 'mg_refresh' };
}

// Cross-site deployments (COOKIE_SAMESITE=none) need every auth cookie to be SameSite=None,
// otherwise the browser never sends them from the frontend's domain.
const accessSameSite = () => env.COOKIE_SAMESITE;
const refreshSameSite = () => (env.COOKIE_SAMESITE === 'none' ? 'none' : 'strict');

function setAuthCookies(res, { accessToken, refreshToken, refreshExpiresAt, scope = 'web' }) {
  const names = getCookieNames(scope);
  const baseCookie = {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    domain: env.COOKIE_DOMAIN || undefined,
  };

  res.cookie(names.access, accessToken, {
    ...baseCookie,
    sameSite: accessSameSite(),
    path: '/',
    maxAge: 15 * 60 * 1000,
  });

  res.cookie(names.refresh, refreshToken, {
    ...baseCookie,
    sameSite: refreshSameSite(),
    path: '/api/v1/auth',
    expires: refreshExpiresAt,
  });

  issueCsrfCookie(res);
}

function clearAuthCookies(res, scope = 'web') {
  const names = getCookieNames(scope);
  const baseCookie = {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    domain: env.COOKIE_DOMAIN || undefined,
  };
  res.clearCookie(names.access, { ...baseCookie, sameSite: accessSameSite(), path: '/' });
  res.clearCookie(names.refresh, {
    ...baseCookie,
    sameSite: refreshSameSite(),
    path: '/api/v1/auth',
  });
}

module.exports = {
  hashToken,
  signAccessToken,
  verifyAccessToken,
  createRefreshSession,
  setAuthCookies,
  clearAuthCookies,
};
