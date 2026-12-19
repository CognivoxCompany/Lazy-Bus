const mongoose = require('mongoose');

/**
 * Platform-wide settings. Exactly one document exists (key: 'platform').
 * Secrets (Cloudinary API secret, payment keys, SMTP) are NEVER stored here – they stay in backend/.env.
 */
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'platform', immutable: true },

    // General & business info
    platformName: { type: String, trim: true, maxlength: 60, default: 'LazyBus' },
    tagline: { type: String, trim: true, maxlength: 120, default: 'Travel Smart, Travel Better' },
    companyName: { type: String, trim: true, maxlength: 150, default: 'Cognivox Technology Private Limited' },
    supportEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: 'support@lazybus.in' },
    supportPhone: { type: String, trim: true, maxlength: 20, default: '+91 1800 120 4545' },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    timezone: { type: String, default: 'Asia/Kolkata' },

    // Booking & pricing rules
    commissionRate: { type: Number, min: 0, max: 50, default: 8.5 },
    convenienceFee: { type: Number, min: 0, max: 1000, default: 30 },
    gstRate: { type: Number, min: 0, max: 28, default: 5 },
    maxSeatsPerBooking: { type: Number, min: 1, max: 10, default: 6 },
    cancellationCutoffHours: { type: Number, min: 0, max: 72, default: 4 },
    // Refund slabs: hours before departure → % refunded (see utils/refundPolicy). Empty = full refund before the cut-off.
    refundSlabs: {
      type: [new mongoose.Schema({ hours: { type: Number, min: 0, max: 720 }, percent: { type: Number, min: 0, max: 100 } }, { _id: false })],
      default: [],
    },
    // A man cannot book the seat right next to a woman travelling alone in that pair (Ladies seat rule).
    ladiesSeatRule: { type: Boolean, default: true },

    // Dynamic (occupancy) pricing – edited from the Pricing page.
    dynamicPricing: {
      enabled: { type: Boolean, default: false },
      tiers: {
        type: [new mongoose.Schema({ occupancy: { type: Number, min: 1, max: 100 }, percent: { type: Number, min: 0, max: 100 } }, { _id: false })],
        default: [{ occupancy: 70, percent: 5 }, { occupancy: 90, percent: 10 }],
      },
    },

    // Refer & Earn – edited from admin → Refer & Earn.
    referral: {
      enabled: { type: Boolean, default: true },
      // Reward for the customer who shared the code, and for the friend who used it.
      // flat = fixed ₹; percent = % of the friend's first trip fare, capped at maxAmount (0 = no cap).
      referrerReward: {
        type: { type: String, enum: ['flat', 'percent'], default: 'flat' },
        value: { type: Number, min: 0, max: 10000, default: 100 },
        maxAmount: { type: Number, min: 0, max: 100000, default: 0 },
      },
      friendReward: {
        type: { type: String, enum: ['flat', 'percent'], default: 'flat' },
        value: { type: Number, min: 0, max: 10000, default: 100 },
        maxAmount: { type: Number, min: 0, max: 100000, default: 0 },
      },
      minTripAmount: { type: Number, min: 0, max: 100000, default: 0 }, // friend's first trip must cost at least this
      joinWindowDays: { type: Number, min: 1, max: 365, default: 30 }, // a code can be used this many days after signing up
      maxRewardsPerReferrer: { type: Number, min: 0, max: 10000, default: 0 }, // 0 = no limit
      terms: { type: String, trim: true, maxlength: 2000, default: '' },
    },

    // Payment methods
    razorpayEnabled: { type: Boolean, default: true },
    upiEnabled: { type: Boolean, default: true },
    walletEnabled: { type: Boolean, default: true },
    codEnabled: { type: Boolean, default: false },

    // Notifications
    smsAlerts: { type: Boolean, default: true },
    emailAlerts: { type: Boolean, default: true },
    pushNotifications: { type: Boolean, default: true },

    // System
    maintenanceMode: { type: Boolean, default: false },
    autoApproveRefunds: { type: Boolean, default: false }, // customer cancellations are approved at once (policy refund)

    // Media (public, non-secret)
    cloudinaryUploadPreset: { type: String, trim: true, maxlength: 100, default: '' },

    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

settingSchema.index({ key: 1 }, { unique: true });

module.exports = mongoose.models.Setting || mongoose.model('Setting', settingSchema);
