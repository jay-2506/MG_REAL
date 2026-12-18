class ApiResponse {
  static send(res, { statusCode = 200, message = 'Success', data = null, meta = null }) {
    const payload = {
      success: statusCode >= 200 && statusCode < 400,
      message,
      data,
      requestId: res.locals.requestId || null,
    };
    if (meta) {
      payload.meta = meta;
    }
    return res.status(statusCode).json(payload);
  }
}

module.exports = ApiResponse;
