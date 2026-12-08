const mongoose = require('mongoose');
const { ROLES, USER_STATUS, AUTH_PROVIDERS } = require('../utils/constants');

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, maxlength: 200 },
    line2: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    country: { type: String, trim: true, maxlength: 100 },
  },
  { _id: false }
);

/**
 * Single authoritative collection for customers AND admins.
 * email / phone are only stored once verified (by Firebase or backend email OTP),
 * so the unique indexes below effectively enforce uniqueness of verified identifiers.
 */
const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, trim: true, maxlength: 60, default: '' },
    lastName: { type: String, trim: true, maxlength: 60, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 20 }, // E.164, e.g. +919876543210
    // Mobile number typed by the customer (e.g. on the app's Register tab). NOT verified, so it is never used
    // to log in or link accounts; it only pre-fills the contact number on bookings.
    contactPhone: { type: String, trim: true, maxlength: 20, default: '' },
    firebaseUid: { type: String, trim: true, maxlength: 128 },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    authProviders: {
      type: [{ type: String, enum: Object.values(AUTH_PROVIDERS) }],
      default: [],
    },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.CUSTOMER, immutable: false },
    status: { type: String, enum: Object.values(USER_STATUS), default: USER_STATUS.ACTIVE },
    profileImage: { type: String, trim: true, default: '' },
    // Cloudinary public_id of an image we uploaded (empty for external URLs, e.g. Google avatar).
    profileImagePublicId: { type: String, trim: true, default: '', select: false },
    address: { type: addressSchema, default: undefined },
    // Customer app "Personal Information" extras.
    gender: { type: String, enum: ['male', 'female', 'other', ''], default: '' },
    dateOfBirth: { type: String, default: '' }, // YYYY-MM-DD
    // Customer app Settings → App Preferences / Notifications.
    preferences: {
      language: { type: String, enum: ['en', 'hi'], default: 'en' },
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
      fontSize: { type: String, enum: ['small', 'medium', 'large'], default: 'medium' },
      notifications: {
        push: { type: Boolean, default: true },
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: true },
      },
    },
    referralCode: { type: String, trim: true, uppercase: true }, // made on first visit to Refer & Earn
    lastLogin: { type: Date },
  },
  { timestamps: true, versionKey: false }
);

const presentString = (field) => ({ partialFilterExpression: { [field]: { $type: 'string' } } });
userSchema.index({ email: 1 }, { unique: true, ...presentString('email') });
userSchema.index({ phone: 1 }, { unique: true, ...presentString('phone') });
userSchema.index({ firebaseUid: 1 }, { unique: true, ...presentString('firebaseUid') });
userSchema.index({ role: 1, status: 1 });
userSchema.index({ referralCode: 1 }, { unique: true, ...presentString('referralCode') });

/** Safe public projection – never leaks internal fields. */
userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    firstName: this.firstName,
    lastName: this.lastName,
    email: this.email || null,
    phone: this.phone || null,
    contactPhone: this.contactPhone || null,
    isEmailVerified: this.isEmailVerified,
    isPhoneVerified: this.isPhoneVerified,
    authProviders: this.authProviders,
    role: this.role,
    status: this.status,
    profileImage: this.profileImage || null,
    address: this.address || null,
    gender: this.gender || null,
    dateOfBirth: this.dateOfBirth || null,
    lastLogin: this.lastLogin || null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
