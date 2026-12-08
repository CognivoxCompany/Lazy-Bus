const mongoose = require('mongoose');

/** Audit trail of every fare change: schedule base fares, bulk changes, fare rules and surge settings. */
const priceLogSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['base_fare', 'bulk', 'rule_created', 'rule_updated', 'rule_deleted', 'dynamic'], required: true },
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule' },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
    operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator' },
    rule: { type: mongoose.Schema.Types.ObjectId, ref: 'FareRule' },
    label: { type: String, trim: true, maxlength: 200 }, // e.g. "DEL-JAI 20:00 • RS Travels" or rule name
    summary: { type: String, trim: true, maxlength: 300 },
    oldValue: Number,
    newValue: Number,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

priceLogSchema.index({ createdAt: -1 });
priceLogSchema.index({ kind: 1, createdAt: -1 });

module.exports = mongoose.models.PriceLog || mongoose.model('PriceLog', priceLogSchema);
