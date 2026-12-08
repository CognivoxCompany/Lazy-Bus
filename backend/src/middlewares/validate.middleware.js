const ApiError = require('../utils/ApiError');

/**
 * Minimal schema validator (no extra dependency).
 * schema: { field: (value, body) => string|null }  – return an error message or null.
 * Unknown fields are stripped from req.body so clients cannot smuggle e.g. `role`.
 */
const validate = (schema) => (req, res, next) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const errors = {};
  const clean = {};
  Object.entries(schema).forEach(([field, check]) => {
    const msg = check(body[field], body);
    if (msg) errors[field] = msg;
    else if (body[field] !== undefined) clean[field] = body[field];
  });
  if (Object.keys(errors).length) return next(ApiError.badRequest('Validation failed', errors));
  req.body = clean;
  return next();
};

module.exports = { validate };
