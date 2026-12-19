const Setting = require('../models/Setting');
const ApiError = require('../utils/ApiError');
const { razorpayConfigured } = require('../config/payment');
const { EDITABLE_FIELDS } = require('../validators/settings.validator');

const KEY = 'platform';
const PAYMENT_KEYS = ['razorpayEnabled', 'upiEnabled', 'walletEnabled', 'codEnabled'];
const PUBLIC_FIELDS = [
  'platformName', 'tagline', 'companyName', 'supportEmail', 'supportPhone', 'currency', 'timezone',
  'convenienceFee', 'gstRate', 'maxSeatsPerBooking', 'cancellationCutoffHours', 'refundSlabs', 'ladiesSeatRule',
  ...PAYMENT_KEYS, 'maintenanceMode',
];

/** Returns the single settings document, creating it with defaults on first use (race-safe). */
async function getSettingsDoc() {
  return Setting.findOneAndUpdate(
    { key: KEY },
    { $setOnInsert: { key: KEY } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).populate('updatedBy', 'firstName lastName email');
}

/** Cloudinary status is read from .env; only non-secret parts ever leave the server. */
function mediaStatus() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
  const apiKey = process.env.CLOUDINARY_API_KEY || '';
  return {
    cloudinaryConnected: Boolean(cloudName && apiKey && process.env.CLOUDINARY_API_SECRET),
    cloudinaryCloudName: cloudName,
    cloudinaryApiKeyMasked: apiKey ? `${'•'.repeat(Math.max(apiKey.length - 4, 4))}${apiKey.slice(-4)}` : '',
  };
}

function toAdminJSON(doc) {
  const out = {};
  [...EDITABLE_FIELDS, 'currency', 'timezone'].forEach((f) => { out[f] = doc[f]; });
  const by = doc.updatedBy;
  return {
    ...out,
    ...mediaStatus(),
    updatedAt: doc.updatedAt,
    updatedBy: by && by._id ? { id: by._id.toString(), name: [by.firstName, by.lastName].filter(Boolean).join(' ') || by.email } : null,
  };
}

function toPublicJSON(doc) {
  const out = {};
  PUBLIC_FIELDS.forEach((f) => { out[f] = doc[f]; });
  out.razorpayConfigured = razorpayConfigured();
  out.referralEnabled = doc.referral?.enabled !== false;
  return out;
}

async function getAdminSettings() {
  return toAdminJSON(await getSettingsDoc());
}

async function getPublicSettings() {
  return toPublicJSON(await getSettingsDoc());
}

async function updateSettings(changes, adminId) {
  const keys = Object.keys(changes);
  if (!keys.length) throw ApiError.badRequest('No valid settings were sent to update.');

  const update = {};
  keys.forEach((k) => { update[k] = typeof changes[k] === 'string' ? changes[k].trim() : changes[k]; });

  const current = await getSettingsDoc();
  const next = { ...current.toObject(), ...update };
  if (!PAYMENT_KEYS.some((k) => next[k])) {
    throw ApiError.badRequest('At least one payment method must stay enabled.');
  }

  await Setting.updateOne({ key: KEY }, { $set: { ...update, updatedBy: adminId } }, { runValidators: true });
  return getAdminSettings();
}

module.exports = { getAdminSettings, getPublicSettings, updateSettings, getSettingsDoc };
