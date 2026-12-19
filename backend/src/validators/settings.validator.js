const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9][0-9 -]{6,18}[0-9]$/;
const PRESET_RE = /^[A-Za-z0-9_-]*$/;

const text = (label, max, { required = true, pattern, patternMsg } = {}) => (v) => {
  if (v === undefined) return null; // partial update
  if (typeof v !== 'string') return `${label} must be text.`;
  const t = v.trim();
  if (required && !t) return `${label} is required.`;
  if (t.length > max) return `${label} must be ${max} characters or fewer.`;
  if (/[<>]/.test(t)) return `${label} cannot contain < or >.`;
  if (pattern && t && !pattern.test(t)) return patternMsg;
  return null;
};

const num = (label, min, max, { integer = false } = {}) => (v) => {
  if (v === undefined) return null;
  if (typeof v !== 'number' || !Number.isFinite(v)) return `${label} must be a number.`;
  if (integer && !Number.isInteger(v)) return `${label} must be a whole number.`;
  if (v < min || v > max) return `${label} must be between ${min} and ${max}.`;
  return null;
};

const bool = (label) => (v) => (v === undefined || typeof v === 'boolean' ? null : `${label} must be true or false.`);

const updateSettingsSchema = {
  platformName: text('Platform name', 60),
  tagline: text('Tagline', 120, { required: false }),
  companyName: text('Company legal name', 150),
  supportEmail: text('Support email', 254, { pattern: EMAIL_RE, patternMsg: 'Enter a valid support email.' }),
  supportPhone: text('Helpline phone', 20, { pattern: PHONE_RE, patternMsg: 'Enter a valid helpline number, e.g. +91 1800 120 4545.' }),
  commissionRate: num('Commission rate', 0, 50),
  convenienceFee: num('Convenience fee', 0, 1000),
  gstRate: num('GST percentage', 0, 28),
  maxSeatsPerBooking: num('Max seats per booking', 1, 10, { integer: true }),
  cancellationCutoffHours: num('Cancellation cut-off hours', 0, 72, { integer: true }),
  refundSlabs: (v) => {
    if (v === undefined) return null;
    if (!Array.isArray(v) || v.length > 6) return 'Refund slabs must be a list of up to 6.';
    const bad = v.some((s) => !s || typeof s !== 'object' || !Number.isInteger(s.hours) || s.hours < 0 || s.hours > 720
      || typeof s.percent !== 'number' || s.percent < 0 || s.percent > 100);
    if (bad) return 'Each refund slab needs hours (0–720) and percent (0–100).';
    if (new Set(v.map((s) => s.hours)).size !== v.length) return 'Two refund slabs have the same hours.';
    return null;
  },
  ladiesSeatRule: bool('Ladies seat rule'),
  razorpayEnabled: bool('Razorpay'),
  upiEnabled: bool('UPI'),
  walletEnabled: bool('Wallet'),
  codEnabled: bool('Pay at counter'),
  smsAlerts: bool('SMS alerts'),
  emailAlerts: bool('Email alerts'),
  pushNotifications: bool('Push notifications'),
  maintenanceMode: bool('Maintenance mode'),
  autoApproveRefunds: bool('Auto-approve refunds'),
  cloudinaryUploadPreset: text('Upload preset', 100, {
    required: false, pattern: PRESET_RE, patternMsg: 'Upload preset can only contain letters, numbers, - and _.',
  }),
};

module.exports = { updateSettingsSchema, EDITABLE_FIELDS: Object.keys(updateSettingsSchema) };
