const crypto = require('crypto');
const { env } = require('../config/env');

/**
 * The frontend server proxies /api to this backend so login cookies are first-party.
 * Every proxied request then arrives from the frontend server's IP, which would make the
 * per-IP rate limiters treat all visitors as one. When a request carries the shared secret,
 * trust the visitor IP the proxy forwarded and use it as req.ip. Without a valid secret the
 * headers are ignored, so clients cannot spoof their IP.
 */
function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function trustedProxyClientIp(req, res, next) {
  const secret = env.PROXY_SHARED_SECRET;
  const provided = req.headers['x-mg-proxy-secret'];
  const forwardedIp = String(req.headers['x-mg-client-ip'] || '').trim();

  if (secret && provided && forwardedIp && forwardedIp.length <= 64 && safeEqual(provided, secret)) {
    Object.defineProperty(req, 'ip', { value: forwardedIp, configurable: true });
  }
  delete req.headers['x-mg-proxy-secret'];
  next();
}

module.exports = trustedProxyClientIp;
