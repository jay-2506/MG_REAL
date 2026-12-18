const rateLimit = require('express-rate-limit');
const HTTP_STATUS = require('../constants/httpStatus');

function buildLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        message,
        code: 'RATE_LIMIT_EXCEEDED',
        requestId: res.locals.requestId || null,
      });
    },
  });
}

const globalLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Too many requests from this IP. Please pause briefly before trying again.',
});

const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many authentication attempts. Please try again after 15 minutes.',
});

const passwordResetLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Too many password reset requests. Please try again later.',
});

const publicFormLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many enquiries submitted in a short period. Please try again shortly.',
});

module.exports = {
  globalLimiter,
  authLimiter,
  passwordResetLimiter,
  publicFormLimiter,
};
