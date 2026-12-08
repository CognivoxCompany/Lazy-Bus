const mongoose = require('mongoose');
const { BUS_TYPES, FARE_RULE_CATEGORIES } = require('../utils/constants');

/**
 * A fare adjustment applied on top of a schedule's base fare when every set condition matches.
 * Empty conditions mean "any". When several rules match a trip, only the highest-priority one applies.
 */
const fareRuleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, enum: FARE_RULE_CATEGORIES, default: 'other' },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', default: null },
    operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator', default: null },
    busTypes: { type: [{ type: String, enum: BUS_TYPES }], default: [] },
    days: { type: [Number], default: [] }, // 0 = Sunday … 6 = Saturday; empty = every day
    dateFrom: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    dateTo: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    adjustType: { type: String, enum: ['percent', 'flat'], required: true },
    adjustValue: { type: Number, required: true }, // +/-; percent or rupees per seat
    priority: { type: Number, min: 0, max: 100, default: 10 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

fareRuleSchema.index({ status: 1, priority: -1 });

module.exports = mongoose.models.FareRule || mongoose.model('FareRule', fareRuleSchema);
