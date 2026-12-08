const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const profileService = require('../../services/profile.service');

const respond = (res, user, message) => sendSuccess(res, { message, data: { user: user.toPublicJSON() } });

exports.getProfile = asyncHandler(async (req, res) => respond(res, req.user, 'Profile fetched'));

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await profileService.updateBasicInfo(req.user, req.body);
  respond(res, user, 'Profile updated');
});

exports.uploadPhoto = asyncHandler(async (req, res) => {
  const user = await profileService.setPhoto(req.user, req.file);
  respond(res, user, 'Profile photo updated');
});

exports.removePhoto = asyncHandler(async (req, res) => {
  const user = await profileService.removePhoto(req.user);
  respond(res, user, 'Profile photo removed');
});

exports.sendEmailChangeOtp = asyncHandler(async (req, res) => {
  const info = await profileService.sendEmailChangeOtp(req.user, req.body.email);
  sendSuccess(res, { message: 'OTP sent to the new email address.', data: info });
});

exports.verifyEmailChange = asyncHandler(async (req, res) => {
  const user = await profileService.confirmEmailChange(req.user, req.body.email, req.body.otp);
  respond(res, user, 'Email address updated');
});

exports.changePhone = asyncHandler(async (req, res) => {
  const user = await profileService.changePhone(req.user, req.body.idToken);
  respond(res, user, 'Mobile number updated');
});
