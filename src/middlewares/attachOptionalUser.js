const { User } = require('../models');
const { verifyAccessToken } = require('../services/tokenService');

/**
 * Attaches req.user when a valid mg_access cookie is present;
 * otherwise continues anonymously without failing.
 */
async function attachOptionalUser(req, _res, next) {
  try {
    const token = req.cookies?.mg_access;
    if (!token) return next();

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub);
    if (user && !user.isArchived && user.status === 'active') {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired optional token
  }
  return next();
}

module.exports = attachOptionalUser;
