class ApiError extends Error {
  constructor(statusCode, message, code, details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || undefined;
    this.details = details || undefined;
    this.isOperational = true;
  }

  static badRequest(msg, details) { return new ApiError(400, msg, 'BAD_REQUEST', details); }
  static unauthorized(msg = 'Not authenticated') { return new ApiError(401, msg, 'UNAUTHORIZED'); }
  static forbidden(msg = 'Forbidden') { return new ApiError(403, msg, 'FORBIDDEN'); }
  static notFound(msg = 'Not found') { return new ApiError(404, msg, 'NOT_FOUND'); }
  static conflict(msg) { return new ApiError(409, msg, 'CONFLICT'); }
  static tooMany(msg) { return new ApiError(429, msg, 'TOO_MANY_REQUESTS'); }
}

module.exports = ApiError;
