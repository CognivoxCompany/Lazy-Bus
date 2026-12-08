const mongoose = require('mongoose');

/**
 * Server-side session backing each issued JWT. Logout revokes the session, so a stolen/old
 * JWT stops working immediately. Designed to later carry a hashed refresh token
 * (refreshTokenHash) for refresh-token rotation without changing the access-token flow.
 */
const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: String, enum: ['phone', 'email', 'google'], required: true },
    userAgent: { type: String, maxlength: 300 },
    ip: { type: String, maxlength: 64 },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    refreshTokenHash: { type: String, select: false }, // reserved for future refresh rotation
  },
  { timestamps: true, versionKey: false }
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.models.Session || mongoose.model('Session', sessionSchema);
