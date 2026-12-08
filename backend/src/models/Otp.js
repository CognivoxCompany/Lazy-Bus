const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    // 'login' codes sign a user in; 'email_change' codes only prove ownership of a new address.
    purpose: { type: String, enum: ['login', 'email_change'], default: 'login' },
    otpHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

// TTL cleanup: MongoDB deletes the document once expiresAt passes.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpSchema.index({ email: 1, purpose: 1, createdAt: -1 });

module.exports = mongoose.models.Otp || mongoose.model('Otp', otpSchema);
