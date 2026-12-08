const mongoose = require('mongoose');

const TAGS = ['on_time', 'clean_bus', 'comfortable_seats', 'polite_staff', 'safe_driving', 'good_ac', 'late', 'dirty', 'rude_staff', 'rash_driving'];

/** A customer's rating of a trip they travelled on. One per booking; shown on Bus Details and search cards (per bus). */
const ratingSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
    operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator' },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
    travelDate: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 500, default: '' },
    tags: { type: [{ type: String, enum: TAGS }], default: [] },
    reviewerName: { type: String, trim: true, maxlength: 60, default: '' }, // "Prince R."
    status: { type: String, enum: ['published', 'hidden'], default: 'published' }, // admin can hide abuse
  },
  { timestamps: true, versionKey: false }
);

ratingSchema.index({ booking: 1 }, { unique: true });
ratingSchema.index({ bus: 1, status: 1, createdAt: -1 });
ratingSchema.index({ user: 1, createdAt: -1 });

ratingSchema.statics.TAGS = TAGS;

module.exports = mongoose.models.Rating || mongoose.model('Rating', ratingSchema);
