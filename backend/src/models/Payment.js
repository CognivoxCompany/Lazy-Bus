const mongoose = require('mongoose');
const { PAYMENT_METHODS } = require('../utils/constants');

/**
 * Money ledger. Every collected payment and every refund is its own row,
 * so revenue = sum(payments) - sum(refunds) is always auditable.
 */
const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    kind: { type: String, enum: ['payment', 'refund'], required: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    reference: { type: String, trim: true, maxlength: 100, default: '' }, // UPI ref / txn id
    status: { type: String, enum: ['success', 'failed'], default: 'success' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

paymentSchema.index({ createdAt: -1, kind: 1, status: 1 });

module.exports = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
