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

  req.user = user;
  req.auth = { sessionId: session._id, provider: session.provider };
  next();
});

module.exports = { protect };
