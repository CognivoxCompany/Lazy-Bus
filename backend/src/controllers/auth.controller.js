const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const authService = require('../services/auth.service');

const meta = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') });

const loginPayload = (result) => ({
  user: result.user.toPublicJSON(),
  token: result.token,
  tokenType: 'Bearer',
  expiresAt: result.expiresAt,
  isNewUser: result.isNewUser,
});

exports.firebaseLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginWithFirebase(req.body.idToken, meta(req));
  sendSuccess(res, { statusCode: result.isNewUser ? 201 : 200, message: 'Login successful', data: loginPayload(result) });
});

exports.sendEmailOtp = asyncHandler(async (req, res) => {
  const info = await authService.sendEmailOtp(req.body.email);
  sendSuccess(res, { message: 'OTP sent to your email address.', data: info });
});

exports.verifyEmailOtp = asyncHandler(async (req, res) => {
  const result = await authService.loginWithEmailOtp(req.body.email, req.body.otp, meta(req), {
    firstName: req.body.firstName, lastName: req.body.lastName, phone: req.body.phone,
  });
  sendSuccess(res, { statusCode: result.isNewUser ? 201 : 200, message: 'Login successful', data: loginPayload(result) });
});

exports.me = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Profile fetched', data: { user: req.user.toPublicJSON() } });
});

exports.logout = asyncHandler(async (req, res) => {
  await authService.logout(req.auth.sessionId);
  sendSuccess(res, { message: 'Logged out. This session token has been revoked on the server.' });
});
