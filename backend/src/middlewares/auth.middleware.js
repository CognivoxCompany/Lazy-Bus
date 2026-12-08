const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');
const Session = require('../models/Session');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { USER_STATUS } = require('../utils/constants');

/**
 * protect – verifies the backend JWT, checks the server-side session is not revoked,
 * reloads the user from MongoDB (role/status are taken from the DB, never from the token).
 */
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized('Authentication token missing.');

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (e) {
    throw ApiError.unauthorized(e.name === 'TokenExpiredError' ? 'Token expired. Please sign in again.' : 'Invalid token.');
  }

  const session = await Session.findById(payload.sid).lean();
  if (!session || session.revokedAt || String(session.user) !== payload.sub || session.expiresAt <= new Date()) {
    throw ApiError.unauthorized('Session has been revoked or expired. Please sign in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('User no longer exists.');
  if (user.status === USER_STATUS.BLOCKED) throw ApiError.forbidden('Your account has been blocked. Please contact support.');
  if (user.status === USER_STATUS.DELETED) throw ApiError.unauthorized('This account has been deleted.');

  req.user = user;
  req.auth = { sessionId: session._id, provider: session.provider };
  next();
});

/**
 * optionalAuth – for public pages that show a little more to a signed-in user (e.g. "your" held seats).
 * A missing or bad token is not an error here: the request just continues without req.user.
 */
const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return protect(req, res, (err) => {
    if (err) { req.user = undefined; req.auth = undefined; }
    next();
  });
};

module.exports = { protect, optionalAuth };
