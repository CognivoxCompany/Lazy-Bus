const { emailRule, otpRule } = require('./auth.validator');

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;

const name = (label, required) => (v) => {
  if (v === undefined) return required ? `${label} is required.` : null;
  if (typeof v !== 'string') return `${label} must be text.`;
  const t = v.trim();
  if (!t) return required ? `${label} is required.` : null;
  if (t.length > 60) return `${label} must be 60 characters or fewer.`;
  if (!NAME_RE.test(t)) return `${label} can only contain letters, spaces, dots, hyphens and apostrophes.`;
  return null;
};

const idToken = (v) =>
  typeof v === 'string' && v.length > 20 && v.length < 5000 ? null : 'A valid phone verification token is required.';

module.exports = {
  updateProfileSchema: { firstName: name('First name', true), lastName: name('Last name', false) },
  emailChangeSendSchema: { email: emailRule },
  emailChangeVerifySchema: { email: emailRule, otp: otpRule },
  phoneChangeSchema: { idToken },
};
