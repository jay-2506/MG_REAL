const crypto = require('crypto');

function requestId(req, res, next) {
  const id = req.headers['x-request-id'] || `req_${crypto.randomBytes(8).toString('hex')}`;
  res.locals.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
}

module.exports = requestId;
