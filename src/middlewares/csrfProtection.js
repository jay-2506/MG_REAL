const crypto = require('crypto');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { env } = require('../config/env');
const { isOriginAllowed } = require('../config/cors');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const CSRF_COOKIE = 'mg_csrf';
const CSRF_HEADER = 'X-CSRF-Token';

function issueCsrfCookie(res) {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false, // Readable by the frontend when it is on the same site as the API
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    domain: env.COOKIE_DOMAIN || undefined,
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  });
  // A cross-site frontend cannot read the cookie, so it also gets the token in a header.
  res.setHeader(CSRF_HEADER, token);
  return token;
}

/**
 * GET /auth/csrf: returns the current CSRF token (issuing one if missing), so a frontend
 * on another domain can recover it after a page reload.
 */
function getCsrfToken(req, res) {
  let token = req.cookies?.[CSRF_COOKIE];
  if (token) {
    res.setHeader(CSRF_HEADER, token);
  } else {
    token = issueCsrfCookie(res);
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ success: true, data: { csrfToken: token } });
}

function timingSafeMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Double-submit CSRF + Origin verification for authenticated cookie sessions.
 */
function verifyCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.headers.origin;
  if (origin && !isOriginAllowed(origin)) {
    return next(
      new ApiError(HTTP_STATUS.FORBIDDEN, 'Origin not permitted', 'CSRF_ORIGIN_INVALID')
    );
  }

  const hasSessionCookie = Boolean(
    req.cookies?.mg_access ||
      req.cookies?.mg_refresh ||
      req.cookies?.mg_admin_access ||
      req.cookies?.mg_admin_refresh
  );
  if (!hasSessionCookie) return next();

  const cookieToken = req.cookies?.mg_csrf;
  const headerToken = req.headers['x-csrf-token'];

  if (!timingSafeMatch(cookieToken, headerToken)) {
    return next(
      new ApiError(HTTP_STATUS.FORBIDDEN, 'CSRF validation failed', 'CSRF_INVALID')
    );
  }

  return next();
}

module.exports = { issueCsrfCookie, verifyCsrf, getCsrfToken };
