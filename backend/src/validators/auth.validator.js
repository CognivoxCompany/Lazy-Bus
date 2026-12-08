const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const email = (v) => {
  if (typeof v !== 'string' || !v.trim()) return 'Email is required.';
  if (v.length > 254 || !EMAIL_RE.test(v.trim())) return 'Enter a valid email address.';
  return null;
};

const otp = (v) => (typeof v === 'string' && /^\d{6}$/.test(v) ? null : 'OTP must be a 6-digit code.');

const idToken = (v) =>
  typeof v === 'string' && v.length > 20 && v.length < 5000 ? null : 'A valid Firebase idToken is required.';

/** Normalises email in-place after validation. */
const normalizeEmail = (req, res, next) => {
  req.body.email = req.body.email.trim().toLowerCase();
  next();
};

module.exports = {
  firebaseLoginSchema: { idToken },
  sendEmailOtpSchema: { email },
  verifyEmailOtpSchema: { email, otp },
  normalizeEmail,
  emailRule: email,
  otpRule: otp,
};
