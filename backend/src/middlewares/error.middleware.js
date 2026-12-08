const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { sendError } = require('../utils/ApiResponse');

function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl.split('?')[0]} not found`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') return sendError(res, { statusCode: 400, message: 'Malformed JSON body.', code: 'BAD_REQUEST' });
  if (err.type === 'entity.too.large') return sendError(res, { statusCode: 413, message: 'Request body too large.' });
  if (err.message && err.message.startsWith('CORS')) return sendError(res, { statusCode: 403, message: 'Origin not allowed.', code: 'FORBIDDEN' });
  if (err.code === 11000) return sendError(res, { statusCode: 409, message: 'Duplicate value.', code: 'CONFLICT' });
  if (err.name === 'CastError') return sendError(res, { statusCode: 400, message: 'Invalid identifier.', code: 'BAD_REQUEST' });

  if (err instanceof ApiError) {
    if (err.retryAfter) res.set('Retry-After', String(err.retryAfter));
    return sendError(res, { statusCode: err.statusCode, message: err.message, code: err.code, details: err.details });
  }

  // Unknown error: log name/message only (no request bodies, tokens or OTPs).
  console.error('[error]', err.name, env.isProduction ? '' : err.message);
  return sendError(res, { statusCode: 500, message: 'Internal server error', code: 'INTERNAL' });
}

module.exports = { notFound, errorHandler };
