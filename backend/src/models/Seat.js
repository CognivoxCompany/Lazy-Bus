const mongoose = require('mongoose');

/**
 * One document per reserved seat on a specific trip (schedule + travel date).
 * The unique index is what makes double-booking impossible, even under concurrent requests.
 * Cancelling a booking deletes its seat documents, freeing the seats.
 */
const seatSchema = new mongoose.Schema(
  {
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    travelDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    seatNo: { type: String, required: true, trim: true, maxlength: 10 },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

seatSchema.index({ schedule: 1, travelDate: 1, seatNo: 1 }, { unique: true });

module.exports = mongoose.models.Seat || mongoose.model('Seat', seatSchema);
