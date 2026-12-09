const mongoose = require('mongoose');

/**
 * Referral codes made by an admin (e.g. for a partner, influencer or campaign). A new customer enters one
 * like a friend's code; only that customer (the "friend") gets the reward, when their first trip is completed.
 */
const rewardSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['flat', 'percent'], required: true },
    value: { type: Number, min: 1, max: 10000, required: true },
    maxAmount: { type: Number, min: 0, max: 100000, default: 0 }, // percent only; 0 = no cap
  },
  { _id: false }
);

const referralCodeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 },
    name: { type: String, required: true, trim: true, maxlength: 80 }, // who/what it is for, e.g. "Rahul (YouTube)"
    description: { type: String, trim: true, maxlength: 300, default: '' },
    friendReward: { type: rewardSchema, required: true },
    usageLimit: { type: Number, min: 0, max: 10000000, default: 0 }, // 0 = no limit
    usedCount: { type: Number, min: 0, default: 0 },
    validFrom: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    validTo: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

referralCodeSchema.index({ code: 1 }, { unique: true });

module.exports = mongoose.models.ReferralCode || mongoose.model('ReferralCode', referralCodeSchema);
