const mongoose = require('mongoose');

/**
 * A phone that can receive push notifications (Firebase Cloud Messaging token).
 * Tied to the login session that registered it: when that session logs out or is
 * revoked (Settings → Login Activity), the phone stops getting pushes.
 */
const pushTokenSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, trim: true, maxlength: 4096 },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    platform: { type: String, enum: ['android', 'ios', 'web'], default: 'android' },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true, versionKey: false }
);

pushTokenSchema.index({ token: 1 }, { unique: true });

module.exports = mongoose.models.PushToken || mongoose.model('PushToken', pushTokenSchema);
