const mongoose = require('mongoose');

/**
 * A seat a customer has picked and is paying for. Held seats cannot be taken by anyone else until
 * the hold expires. Expired holds are ignored everywhere (expiresAt > now) and MongoDB deletes them via TTL.
 */
const seatHoldSchema = new mongoose.Schema(
  {
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    travelDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    seatNo: { type: String, required: true, trim: true, maxlength: 10 },
    leg: { type: Number, required: true, min: 0, max: 40 }, // one document per leg, like Seat
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

seatHoldSchema.index({ schedule: 1, travelDate: 1, seatNo: 1, leg: 1 }, { unique: true });
seatHoldSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.models.SeatHold || mongoose.model('SeatHold', seatHoldSchema, 'seatholdlegs');
