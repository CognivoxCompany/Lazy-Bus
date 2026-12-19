const mongoose = require('mongoose');

/**
 * A reserved seat on one leg of a trip (schedule + travel date). Leg k = from stop k to stop k+1 of the route.
 * A booking from stop i to stop j writes one document per leg i … j-1, so the same seat can be sold again
 * for a part of the route nobody is sitting on (Laukaha → Purnia, then Purnia → Delhi).
 * The unique index is what makes double-booking impossible, even under concurrent requests.
 * Cancelling a booking deletes its documents, freeing the seat on those legs.
 * (Collection "seatlegs"; the old whole-trip "seats" collection is copied in by migrateSeatLegs at start-up.)
 */
const seatSchema = new mongoose.Schema(
  {
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    travelDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    seatNo: { type: String, required: true, trim: true, maxlength: 10 },
    leg: { type: Number, required: true, min: 0, max: 40 },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true }, // Booking, or the Checkout before payment
    blocked: { type: Boolean, default: false }, // held back by the admin (staff / counter quota), not a sale
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

seatSchema.index({ schedule: 1, travelDate: 1, seatNo: 1, leg: 1 }, { unique: true });

module.exports = mongoose.models.Seat || mongoose.model('Seat', seatSchema, 'seatlegs');
