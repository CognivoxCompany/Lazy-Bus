const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { uploadImage, destroyImage: destroyQuietly } = require('./media.service');
const { AUTH_PROVIDERS } = require('../utils/constants');
const otpService = require('./otp.service');
const userService = require('./user.service');
const { firebaseAuth } = require('./auth.service');

const PHOTO_FOLDER = 'lazybus/profiles';

/** Updates display name only – identifiers (email/phone) have their own verified flows. */
async function updateBasicInfo(user, { firstName, lastName }) {
  if (firstName !== undefined) user.firstName = firstName.trim();
  if (lastName !== undefined) user.lastName = lastName.trim();
  return userService.saveUser(user);
}

async function setPhoto(user, file) {
  if (!file) throw ApiError.badRequest('Photo file is required (field name: "photo").');

  const result = await uploadImage(file.buffer, {
    folder: PHOTO_FOLDER,
    publicId: `${user._id}-${Date.now()}`,
    transformation: [{ width: 512, height: 512, crop: 'fill', gravity: 'face' }],
  });

  const fresh = await User.findById(user._id).select('+profileImagePublicId');
  const oldPublicId = fresh.profileImagePublicId;
  fresh.profileImage = result.secure_url;
  fresh.profileImagePublicId = result.public_id;
  await userService.saveUser(fresh);
  await destroyQuietly(oldPublicId);
  return fresh;
}

async function removePhoto(user) {
  const fresh = await User.findById(user._id).select('+profileImagePublicId');
  const oldPublicId = fresh.profileImagePublicId;
  fresh.profileImage = '';
  fresh.profileImagePublicId = '';
  await userService.saveUser(fresh);
  await destroyQuietly(oldPublicId);
  return fresh;
}

async function assertEmailAvailable(user, email) {
  if (user.email === email) throw ApiError.badRequest('This is already your current email address.');
  const taken = await User.exists({ email, _id: { $ne: user._id } });
  if (taken) throw ApiError.conflict('This email is already linked to another account.');
}

async function sendEmailChangeOtp(user, email) {
  await assertEmailAvailable(user, email);
  return otpService.sendEmailOtp(email, 'email_change');
}

async function confirmEmailChange(user, email, otp) {
  await assertEmailAvailable(user, email);
  await otpService.verifyEmailOtp(email, otp, 'email_change');
  user.email = email;
  user.isEmailVerified = true;
  userService.addProvider(user, AUTH_PROVIDERS.EMAIL);
  return userService.saveUser(user);
}

/**
 * Phone change: the client verifies the new number with Firebase Phone Auth (SMS OTP)
 * and sends the resulting ID token. We only trust the phone number Firebase put in it.
 */
async function changePhone(user, idToken) {
  let decoded;
  try {
    decoded = await firebaseAuth().verifyIdToken(idToken, true);
  } catch (e) {
    throw ApiError.unauthorized('Invalid or expired phone verification. Please verify the OTP again.');
  }
  const phone = decoded.phone_number;
  if (!phone) throw ApiError.badRequest('Phone verification token has no verified phone number.');
  if (user.phone === phone) throw ApiError.badRequest('This is already your current mobile number.');

  const taken = await User.exists({ phone, _id: { $ne: user._id } });
  if (taken) throw ApiError.conflict('This mobile number is already linked to another account.');

  user.phone = phone;
  user.isPhoneVerified = true;
  userService.addProvider(user, AUTH_PROVIDERS.PHONE);
  return userService.saveUser(user);
}

module.exports = {
  updateBasicInfo,
  setPhoto,
  removePhoto,
  sendEmailChangeOtp,
  confirmEmailChange,
  changePhone,
};
