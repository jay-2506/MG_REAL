const { User } = require('../models');
const { verifyAccessToken } = require('../services/tokenService');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

function buildAuthenticate(expectedScope = 'web') {
  const cookieName = expectedScope === 'admin' ? 'mg_admin_access' : 'mg_access';

  return async function authenticateScoped(req, _res, next) {
    try {
      const token = req.cookies?.[cookieName];
      if (!token) {
        return next(
          new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required.', 'AUTH_REQUIRED')
        );
      }

      let decoded;
      try {
        decoded = verifyAccessToken(token);
      } catch {
        return next(
          new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid or expired session.', 'TOKEN_INVALID')
        );
      }

      if (decoded.scope !== expectedScope) {
        return next(
          new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Session scope mismatch.', 'AUTH_REQUIRED')
        );
      }

      const user = await User.findById(decoded.sub);
      if (!user || user.isArchived || user.status !== 'active') {
        return next(
          new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User account unavailable.', 'USER_UNAVAILABLE')
        );
      }

      // Invalidate any JWT issued before the user's most recent password change
      if (user.passwordChangedAt && decoded.iat) {
        const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
        if (decoded.iat < changedAtSeconds) {
          return next(
            new ApiError(
              HTTP_STATUS.UNAUTHORIZED,
              'Session expired after password change. Please sign in again.',
              'TOKEN_INVALID'
            )
          );
        }
      }

      req.user = user;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

const authenticate = buildAuthenticate('web');
const authenticateAdmin = buildAuthenticate('admin');

module.exports = authenticate;
module.exports.authenticate = authenticate;
module.exports.authenticateAdmin = authenticateAdmin;
