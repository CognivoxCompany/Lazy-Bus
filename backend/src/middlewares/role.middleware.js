const ApiError = require('../utils/ApiError');

/** authorize('admin') / authorize('customer') – uses the role loaded from MongoDB by protect. */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden('You do not have permission to access this resource.'));
  return next();
};

module.exports = { authorize };
