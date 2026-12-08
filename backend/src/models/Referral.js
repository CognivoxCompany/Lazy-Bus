const mongoose = require('mongoose');

/**
 * Refer & Earn. The friend (referee) enters the referrer's code once, before their first trip.
 * When the friend's first trip is completed (travelled, not cancelled), both get the reward.
 * Rewards are recorded here; spending them as wallet money comes with the wallet.
 */
const referralSchema = new mongoose.Schema(
  {
    referrer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    referee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    status: { type: String, enum: ['pending', 'rewarded'], default: 'pending' },
    rewardAmount: { type: Number, default: 0 }, // each side, set when rewarded
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: undefined }, // friend's first trip
    rewardedAt: { type: Date },
  },
  { timestamps: true, versionKey: false }
);

referralSchema.index({ referee: 1 }, { unique: true });
referralSchema.index({ referrer: 1, createdAt: -1 });

module.exports = mongoose.models.Referral || mongoose.model('Referral', referralSchema);
