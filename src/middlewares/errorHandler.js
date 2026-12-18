const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { env } = require('../config/env');

function notFoundHandler(req, _res, next) {
  next(
    new ApiError(
      HTTP_STATUS.NOT_FOUND,
      `Route not found: ${req.method} ${req.originalUrl}`,
      'ROUTE_NOT_FOUND'
    )
  );
}

/**
 * Centralized error serializer — never exposes stack traces, DB internals, or secrets.
 */
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.isOperational ? err.message : 'An unexpected server error occurred.';
  let details = err.isOperational ? err.details : null;

  if (err.name === 'ValidationError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    code = 'MONGOOSE_VALIDATION_ERROR';
    message = 'Submitted data failed validation rules.';
  } else if (err.name === 'CastError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    code = 'INVALID_IDENTIFIER';
    message = 'Invalid resource identifier format.';
  } else if (err.code === 11000) {
    statusCode = HTTP_STATUS.CONFLICT;
    code = 'DUPLICATE_RESOURCE';
    message = 'A record with this unique value already exists.';
  } else if (err.message === 'Origin not permitted by CORS policy') {
    statusCode = HTTP_STATUS.FORBIDDEN;
    code = 'CORS_FORBIDDEN';
    message = 'Origin not permitted.';
  }

  if (env.NODE_ENV !== 'test' && statusCode >= 500) {
    // Full detail goes to the server log only; the client still gets a generic message.
    console.error(
      `[${res.locals.requestId || 'no-req-id'}] Server Error on ${req.method} ${req.originalUrl}:`,
      err.stack || err.message
    );
  }

  const body = {
    success: false,
    message,
    code,
    requestId: res.locals.requestId || null,
  };

  if (details) {
    body.details = details;
  }

  res.status(statusCode).json(body);
}

module.exports = { notFoundHandler, errorHandler };
