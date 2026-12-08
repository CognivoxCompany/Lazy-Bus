const crypto = require('crypto');
const nodemailer = require('nodemailer');
const env = require('../config/env');
const { sendEmail } = require('../config/mail');
const Otp = require('../models/Otp');
const ApiError = require('../utils/ApiError');

function generateOtp() {
  // Cryptographically secure, uniformly distributed 6-digit code.
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

function hashOtp(email, otp) {
  return crypto.createHmac('sha256', env.otp.pepper).update(`${email}:${otp}`).digest('hex');
}

function safeEqualHex(a, b) {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

const PURPOSE_FILTER = {
  // Legacy codes created before `purpose` existed are login codes.
  login: { purpose: { $in: ['login', null] } },
  email_change: { purpose: 'email_change' },
};

const MAIL_COPY = {
  login: { subject: 'Your LazyBus verification code', intro: 'Your LazyBus verification code is' },
  email_change: {
    subject: 'Confirm your new LazyBus email address',
    intro: 'Use this code to confirm your new email address on LazyBus',
  },
};

function purposeFilter(purpose) {
  const f = PURPOSE_FILTER[purpose];
  if (!f) throw new Error(`Unknown OTP purpose: ${purpose}`);
  return f;
}

/** Creates & emails a new OTP. Enforces the per-email resend cooldown. */
async function sendEmailOtp(email, purpose = 'login') {
  const scope = purposeFilter(purpose);
  const latest = await Otp.findOne({ email }).sort({ createdAt: -1 }).lean();
  if (latest) {
    const elapsed = (Date.now() - new Date(latest.createdAt).getTime()) / 1000;
    if (elapsed < env.otp.resendCooldownSeconds) {
      const retryAfter = Math.ceil(env.otp.resendCooldownSeconds - elapsed);
      const err = ApiError.tooMany(`Please wait ${retryAfter}s before requesting a new OTP.`);
      err.retryAfter = retryAfter;
      throw err;
    }
  }

  // Invalidate any still-active codes for this email: only the newest code is valid.
  await Otp.updateMany({ email, consumedAt: null, ...scope }, { $set: { consumedAt: new Date() } });

  // Play Store review account: fixed code, nothing emailed.
  const review = purpose === 'login' && env.reviewLogin && email === env.reviewLogin.email;
  const otp = review ? env.reviewLogin.otp : generateOtp();
  const doc = await Otp.create({
    email,
    purpose,
    otpHash: hashOtp(email, otp),
    expiresAt: new Date(Date.now() + env.otp.ttlSeconds * 1000),
  });

  if (review) {
    return { expiresInSeconds: env.otp.ttlSeconds, resendAfterSeconds: env.otp.resendCooldownSeconds };
  }

  try {
    await sendEmail(nodemailer, {
      to: email,
      subject: MAIL_COPY[purpose].subject,
      text: `${MAIL_COPY[purpose].intro}: ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
      html: `<p>${MAIL_COPY[purpose].intro}:</p><h2 style="letter-spacing:4px">${otp}</h2><p>It expires in 5 minutes. Do not share this code with anyone.</p>`,
    });
  } catch (e) {
    await Otp.deleteOne({ _id: doc._id });
    console.error('[otp] Failed to send OTP email:', e.code || e.name);
    throw new ApiError(502, 'Unable to send OTP email right now. Please try again later.', 'MAIL_FAILED');
  }

  return { expiresInSeconds: env.otp.ttlSeconds, resendAfterSeconds: env.otp.resendCooldownSeconds };
}

/** Verifies an OTP. Single-use, max attempts, expiry enforced atomically. */
async function verifyEmailOtp(email, otp, purpose = 'login') {
  const scope = purposeFilter(purpose);
  const now = new Date();
  // Atomically count the attempt on the current active OTP.
  const record = await Otp.findOneAndUpdate(
    { email, ...scope, consumedAt: null, expiresAt: { $gt: now }, attempts: { $lt: env.otp.maxAttempts } },
    { $inc: { attempts: 1 } },
    { sort: { createdAt: -1 }, new: true }
  ).select('+otpHash');

  if (!record) {
    throw ApiError.badRequest('OTP is invalid, expired or already used. Please request a new one.');
  }

  if (!safeEqualHex(record.otpHash, hashOtp(email, otp))) {
    const remaining = Math.max(env.otp.maxAttempts - record.attempts, 0);
    if (remaining === 0) {
      await Otp.updateOne({ _id: record._id }, { $set: { consumedAt: now } });
      throw ApiError.badRequest('Too many incorrect attempts. Please request a new OTP.');
    }
    throw ApiError.badRequest(`Incorrect OTP. ${remaining} attempt(s) remaining.`);
  }

  // Single-use: consume only if nobody consumed it concurrently.
  const consumed = await Otp.findOneAndUpdate(
    { _id: record._id, consumedAt: null },
    { $set: { consumedAt: now } }
  );
  if (!consumed) throw ApiError.badRequest('OTP has already been used.');
  return true;
}

module.exports = { sendEmailOtp, verifyEmailOtp, hashOtp, generateOtp };
