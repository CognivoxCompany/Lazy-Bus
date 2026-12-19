const mongoose = require('mongoose');

/**
 * What happens to one run of a schedule on one date (a "trip"): cancelled, running late, seats held back,
 * who drives it, and which passengers got on. Created on first use; most trips never need one.
 */
const blockSchema = new mongoose.Schema(
  {
    seats: { type: [String], required: true },
    note: { type: String, trim: true, maxlength: 200, default: '' }, // e.g. "Staff", "Agent Ramesh", "Counter quota"
    boardingPoint: { type: String, trim: true, maxlength: 120, default: '' },
    droppingPoint: { type: String, trim: true, maxlength: 120, default: '' },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: true } // the block's _id is the "booking" its Seat documents point to
);

const tripDaySchema = new mongoose.Schema(
  {
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    travelDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    cancelled: { type: Boolean, default: false },
    cancelReason: { type: String, trim: true, maxlength: 300, default: '' },
    cancelledAt: Date,
    delayMinutes: { type: Number, min: 0, max: 1440, default: 0 },
    delayNote: { type: String, trim: true, maxlength: 300, default: '' },
    delayAt: Date,
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null },
    conductor: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null },
    blocks: { type: [blockSchema], default: [] },
    // Passenger check at boarding: one entry per booking + seat.
    boarding: {
      type: [{
        _id: false,
        booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
        seatNo: { type: String, required: true },
        status: { type: String, enum: ['boarded', 'no_show'], required: true },
        at: { type: Date, default: Date.now },
      }],
      default: [],
    },
  },
  { timestamps: true, versionKey: false }
);

tripDaySchema.index({ schedule: 1, travelDate: 1 }, { unique: true });

module.exports = mongoose.models.TripDay || mongoose.model('TripDay', tripDaySchema);
