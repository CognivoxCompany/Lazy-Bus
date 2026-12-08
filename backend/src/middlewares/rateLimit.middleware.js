const rateLimit = require('express-rate-limit');

const handler = (req, res, next, options) =>
  res.status(options.statusCode).json({ success: false, code: 'TOO_MANY_REQUESTS', message: options.message });

const make = (windowMs, limit, message, keyGenerator) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message,
    handler,
    ...(keyGenerator ? { keyGenerator } : {}),
  });

const emailKey = (req) => `${req.ip}|${String((req.body && req.body.email) || '').toLowerCase().trim()}`;

module.exports = {
  globalLimiter: make(15 * 60 * 1000, 300, 'Too many requests. Please try again later.'),
  authLimiter: make(15 * 60 * 1000, 30, 'Too many authentication attempts. Please try again later.'),
  // OTP send: per IP+email (DB also enforces a 60s per-email cooldown).
  otpSendLimiter: make(15 * 60 * 1000, 5, 'Too many OTP requests. Please try again in 15 minutes.', emailKey),
  otpVerifyLimiter: make(15 * 60 * 1000, 10, 'Too many OTP verification attempts. Please try again later.', emailKey),
};
