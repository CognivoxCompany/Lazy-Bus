const mongoose = require('mongoose');

/**
 * Refer & Earn. The friend (referee) enters a code once, before their first trip: a customer's code
 * (source 'customer') or a code made by an admin (source 'admin', no referrer).
 * When the friend's first trip is completed (travelled, not cancelled), the rewards are given.
 * The reward rules are copied in at that moment the code is used, so later setting changes don't change
 * what was promised. Spending rewards as wallet money comes with the wallet.
 */
const ruleSchema = new mongoose.Schema(
  { type: { type: String, enum: ['flat', 'percent'] }, value: Number, maxAmount: Number },
  { _id: false }
);

const referralSchema = new mongoose.Schema(
  {
    source: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    referrer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required() { return this.source !== 'admin'; } },
    adminCode: { type: mongoose.Schema.Types.ObjectId, ref: 'ReferralCode', default: undefined },
    referee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    rules: {
      referrer: { type: ruleSchema, default: undefined }, // null = referrer gets nothing (admin code / limit reached)
      friend: { type: ruleSchema, default: undefined },
      minTripAmount: { type: Number, default: 0 },
    },
    status: { type: String, enum: ['pending', 'rewarded', 'cancelled'], default: 'pending' },
    rewardAmount: { type: Number, default: 0 }, // older records: each side
    referrerReward: { type: Number, default: 0 },
    refereeReward: { type: Number, default: 0 },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: undefined }, // friend's first trip
    rewardedAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true, versionKey: false }
);

referralSchema.index({ referee: 1 }, { unique: true });
referralSchema.index({ referrer: 1, createdAt: -1 });
referralSchema.index({ adminCode: 1 });
referralSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.models.Referral || mongoose.model('Referral', referralSchema);
