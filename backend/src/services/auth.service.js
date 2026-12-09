const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const admin = require('firebase-admin');
const env = require('../config/env');
const { initFirebaseAdmin } = require('../config/firebase');
const User = require('../models/User');
const Session = require('../models/Session');
const ApiError = require('../utils/ApiError');
const { signAccessToken } = require('../utils/jwt');
const { AUTH_PROVIDERS } = require('../utils/constants');
const userService = require('./user.service');
const otpService = require('./otp.service');

function firebaseAuth() {
  return initFirebaseAdmin(admin).auth();
}

/** Issues a JWT bound to a new server-side session. */
async function issueSession(user, provider, meta = {}) {
  const sessionId = new mongoose.Types.ObjectId();
  const token = signAccessToken({ userId: user._id, sessionId });
  const { exp } = jwt.decode(token);
  await Session.create({
    _id: sessionId,
    user: user._id,
    provider,
    userAgent: meta.userAgent ? String(meta.userAgent).slice(0, 300) : undefined,
    ip: meta.ip,
    expiresAt: new Date(exp * 1000),
  });
  return { token, expiresAt: new Date(exp * 1000).toISOString() };
}

function resolveFirebaseProvider(decoded) {
  const signIn = decoded.firebase && decoded.firebase.sign_in_provider;
  if (signIn === 'phone') return AUTH_PROVIDERS.PHONE;
  if (signIn === 'google.com') return AUTH_PROVIDERS.GOOGLE;
  if (signIn === 'custom' && env.allowFirebaseCustomTokens) {
    // Dev/test only: custom tokens can only be minted with our service account.
    if (decoded.phone_number) return AUTH_PROVIDERS.PHONE;
    if (decoded.email && decoded.email_verified) return AUTH_PROVIDERS.GOOGLE;
  }
  throw ApiError.badRequest('Unsupported Firebase sign-in method. Use phone or Google sign-in.');
}

/**
 * POST /api/auth/firebase – Firebase Phone Auth & Google Sign-In.
 */
async function loginWithFirebase(idToken, meta) {
  let decoded;
  try {
    decoded = await firebaseAuth().verifyIdToken(idToken, true); // true => check revocation
  } catch (e) {
    const revoked = e.code === 'auth/id-token-revoked' || e.code === 'auth/user-disabled';
    throw ApiError.unauthorized(revoked ? 'Firebase session has been revoked.' : 'Invalid or expired Firebase ID token.');
  }

  const provider = resolveFirebaseProvider(decoded);
  const uid = decoded.uid;
  const phone = decoded.phone_number || undefined; // Firebase only sets this after SMS verification
  const email = decoded.email && decoded.email_verified ? decoded.email.toLowerCase() : undefined;

  if (provider === AUTH_PROVIDERS.PHONE && !phone) throw ApiError.badRequest('Firebase token has no verified phone number.');
  if (provider === AUTH_PROVIDERS.GOOGLE && !email) throw ApiError.badRequest('Google account email is not verified.');

  const [byUid, byPhone, byEmail] = await Promise.all([
    User.findOne({ firebaseUid: uid }),
    phone ? User.findOne({ phone }) : null,
    email ? User.findOne({ email }) : null,
  ]);

  const matches = [byUid, byPhone, byEmail].filter(Boolean);
  const distinctIds = [...new Set(matches.map((u) => u._id.toString()))];
  if (distinctIds.length > 1) {
    throw ApiError.conflict('These credentials belong to different accounts. Please contact support to merge them.');
  }

  let user = matches[0];
  let isNewUser = false;

  if (!user) {
    const names = userService.splitName(decoded.name);
    user = await userService.createCustomer({
      ...names,
      firebaseUid: uid,
      phone,
      email,
      authProviders: [provider],
      profileImage: decoded.picture,
    });
    isNewUser = true;
  } else {
    userService.assertActive(user);
    // Linking only uses identifiers Firebase has verified; role is never touched.
    if (!user.firebaseUid) user.firebaseUid = uid;
    if (phone && !user.phone) { user.phone = phone; }
    if (phone && user.phone === phone) user.isPhoneVerified = true;
    if (email && !user.email) { user.email = email; }
    if (email && user.email === email) user.isEmailVerified = true;
    if (!user.firstName && decoded.name) Object.assign(user, userService.splitName(decoded.name));
    if (!user.profileImage && decoded.picture) user.profileImage = decoded.picture;
    userService.addProvider(user, provider);
    user.lastLogin = new Date();
    await userService.saveUser(user);
  }

  const session = await issueSession(user, provider, meta);
  return { user, isNewUser, ...session };
}

async function sendEmailOtp(email) {
  return otpService.sendEmailOtp(email);
}

/**
 * POST /api/auth/email-otp/verify – email ownership is proven by the OTP,
 * so an existing account (admin or customer) with that verified email is signed in as-is.
 */
/** Mobile number as +91XXXXXXXXXX when it is a 10-digit Indian number, otherwise digits with a +. */
function normalizePhone(p) {
  if (!p) return '';
  const digits = p.replace(/\D/g, '');
  if (p.trim().startsWith('+')) return `+${digits}`;
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
}

/**
 * profile (optional, from the Register tab): { firstName, lastName, phone }.
 * Only fills what the account does not have yet, so it never overwrites an existing name.
 */
async function loginWithEmailOtp(email, otp, meta, profile = {}) {
  // Check blocked status before consuming the OTP for a clearer error.
  const existing = await User.findOne({ email });
  if (existing) userService.assertActive(existing);

  await otpService.verifyEmailOtp(email, otp);

  let user = existing;
  let isNewUser = false;
  if (!user) {
    user = await userService.createCustomer({
      email, authProviders: [AUTH_PROVIDERS.EMAIL],
      firstName: (profile.firstName || '').trim(), lastName: (profile.lastName || '').trim(),
    });
    if (profile.phone) { user.contactPhone = normalizePhone(profile.phone); await userService.saveUser(user); }
    isNewUser = true;
  } else {
    user.isEmailVerified = true;
    userService.addProvider(user, AUTH_PROVIDERS.EMAIL);
    user.lastLogin = new Date();
    if (!user.firstName && profile.firstName) { user.firstName = profile.firstName.trim(); user.lastName = (profile.lastName || '').trim(); }
    if (!user.phone && !user.contactPhone && profile.phone) user.contactPhone = normalizePhone(profile.phone);
    await userService.saveUser(user);
  }

  const session = await issueSession(user, AUTH_PROVIDERS.EMAIL, meta);
  return { user, isNewUser, ...session };
}

async function logout(sessionId) {
  await Session.updateOne({ _id: sessionId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  // This phone stops getting push notifications (lazy require: push.service loads firebase-admin).
  await require('./push.service').forgetSessions([sessionId]);
}

module.exports = { loginWithFirebase, sendEmailOtp, loginWithEmailOtp, logout, issueSession, firebaseAuth, normalizePhone };
