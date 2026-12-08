const mongoose = require('mongoose');

const CATEGORIES = ['booking', 'payment', 'refund', 'cancellation', 'bus_service', 'account', 'app', 'other'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

const replySchema = new mongoose.Schema(
  {
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fromSupport: { type: Boolean, default: false }, // true = admin reply
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

/**
 * Help & Support in the customer app.
 * kind 'feedback' = "Send Feedback" (a note + optional app rating); no conversation.
 * kind 'request'  = "Raise Request": a support ticket (ticketNo) with a status and replies both ways.
 */
const feedbackSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['feedback', 'request'], required: true },
    ticketNo: { type: String, trim: true }, // requests only, e.g. SR-7K2Q9X
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    subject: { type: String, trim: true, maxlength: 120, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    appRating: { type: Number, min: 1, max: 5, default: undefined }, // feedback only
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: undefined },
    status: { type: String, enum: STATUSES, default: 'open' },
    replies: { type: [replySchema], default: [] },
    lastReplyAt: { type: Date },
    resolvedAt: { type: Date },
  },
  { timestamps: true, versionKey: false }
);

feedbackSchema.index({ ticketNo: 1 }, { unique: true, partialFilterExpression: { ticketNo: { $type: 'string' } } });
feedbackSchema.index({ user: 1, createdAt: -1 });
feedbackSchema.index({ kind: 1, status: 1, createdAt: -1 });

feedbackSchema.statics.CATEGORIES = CATEGORIES;
feedbackSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.models.Feedback || mongoose.model('Feedback', feedbackSchema);
