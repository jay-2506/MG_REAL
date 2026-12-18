const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { ADMIN_ROLES } = require('../constants/roles');
const { env } = require('../config/env');

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required.', 'AUTH_REQUIRED'));
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(HTTP_STATUS.FORBIDDEN, 'Insufficient permissions.', 'FORBIDDEN')
      );
    }
    return next();
  };
}

/**
 * Enforces strictly single-admin access on /admin APIs:
 * User must hold an admin/super_admin role AND match SINGLE_ADMIN_EMAIL.
 */
function requireSingleAdmin(req, _res, next) {
  if (!req.user) {
    return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Admin authentication required.', 'AUTH_REQUIRED'));
  }

  const designatedEmail = String(env.SINGLE_ADMIN_EMAIL || '').toLowerCase().trim();
  if (!designatedEmail) {
    return next(
      new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Single-admin access is not configured on the server.',
        'ADMIN_NOT_CONFIGURED'
      )
    );
  }

  const isAdminRole = ADMIN_ROLES.includes(req.user.role);
  const matchesDesignatedEmail = req.user.email.toLowerCase().trim() === designatedEmail;

  if (!isAdminRole || !matchesDesignatedEmail) {
    return next(
      new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Access denied. Only the designated MG REALTY administrator may access /admin.',
        'SINGLE_ADMIN_ONLY'
      )
    );
  }

  return next();
}

module.exports = { authorize, requireSingleAdmin };
