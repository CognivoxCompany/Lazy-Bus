const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const email = (v) => {
  if (typeof v !== 'string' || !v.trim()) return 'Email is required.';
  if (v.length > 254 || !EMAIL_RE.test(v.trim())) return 'Enter a valid email address.';
  return null;
};

const otp = (v) => (typeof v === 'string' && /^\d{6}$/.test(v) ? null : 'OTP must be a 6-digit code.');

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
const PHONE_RE = /^\+?[0-9][0-9 -]{6,18}[0-9]$/;
const optName = (label) => (v) => {
  if (v === undefined || v === '') return null;
  if (typeof v !== 'string' || v.trim().length > 60 || !NAME_RE.test(v.trim())) return `${label} can only contain letters, spaces, dots, hyphens and apostrophes (max 60).`;
  return null;
};
const optPhone = (v) => (v === undefined || v === '' || (typeof v === 'string' && PHONE_RE.test(v.trim())) ? null : 'Enter a valid mobile number.');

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
  // Register tab of the app sends name + mobile too; they are only used when the account is new.
  verifyEmailOtpSchema: { email, otp, firstName: optName('First name'), lastName: optName('Last name'), phone: optPhone },
  normalizeEmail,
  emailRule: email,
  otpRule: otp,
};
