const mongoose = require('mongoose');
const { COUPON_CATEGORIES, PAYMENT_METHODS } = require('../utils/constants');

/**
 * A promo code that takes money off the seat total of a booking.
 * Empty conditions (routes, paymentMethods, dates) mean "any". 0 limits mean "no limit".
 * usedCount counts live (not cancelled) bookings and is changed atomically inside booking transactions.
 */
const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true, uppercase: true, match: /^[A-Z0-9]{3,20}$/ },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    category: { type: String, enum: COUPON_CATEGORIES, default: 'general' },
    discountType: { type: String, enum: ['percent', 'flat'], required: true },
    discountValue: { type: Number, required: true, min: 1 },
    maxDiscount: { type: Number, min: 0, default: 0 }, // cap for percent coupons; 0 = no cap
    minBookingAmount: { type: Number, min: 0, default: 0 }, // on the seat total
    validFrom: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    validTo: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    usageLimit: { type: Number, min: 0, default: 0 },
    perUserLimit: { type: Number, min: 0, default: 0 }, // per contact phone
    newUsersOnly: { type: Boolean, default: false }, // phone has no earlier live booking
    routes: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Route' }], default: [] },
    paymentMethods: { type: [{ type: String, enum: PAYMENT_METHODS }], default: [] },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    usedCount: { type: Number, min: 0, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

couponSchema.index({ code: 1 }, { unique: true });
couponSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
