const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * Zod request validator middleware for body, query, and params.
 */
function validate(schemas = {}) {
  return (req, _res, next) => {
    try {
      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          return next(
            new ApiError(
              HTTP_STATUS.BAD_REQUEST,
              'Invalid route parameters',
              'VALIDATION_ERROR',
              result.error.flatten().fieldErrors
            )
          );
        }
        req.params = result.data;
      }

      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          return next(
            new ApiError(
              HTTP_STATUS.BAD_REQUEST,
              'Invalid query parameters',
              'VALIDATION_ERROR',
              result.error.flatten().fieldErrors
            )
          );
        }
        req.query = result.data;
      }

      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          return next(
            new ApiError(
              HTTP_STATUS.BAD_REQUEST,
              'Validation failed',
              'VALIDATION_ERROR',
              result.error.flatten().fieldErrors
            )
          );
        }
        req.body = result.data;
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = validate;
