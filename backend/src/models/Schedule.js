const mongoose = require('mongoose');
const { SCHEDULE_STATUS } = require('../utils/constants');

/** A recurring trip: a bus running a route at a fixed time on selected weekdays. */
const scheduleSchema = new mongoose.Schema(
  {
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true, index: true },
    bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true, index: true },
    operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator', required: true, index: true }, // from bus
    departureTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ }, // IST, HH:mm
    days: { type: [Number], required: true }, // 0 = Sunday … 6 = Saturday
    baseFare: { type: Number, required: true, min: 1, max: 50000 }, // seat (or berth) fare, whole route
    sleeperFare: { type: Number, min: 1, max: 50000, default: null }, // Seater + Sleeper buses: berth fare, whole route
    validFrom: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    validTo: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    offDates: { type: [String], default: [] }, // dates the bus does not run (holiday, trip cancelled), YYYY-MM-DD
    status: { type: String, enum: SCHEDULE_STATUS, default: 'active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

scheduleSchema.index({ bus: 1, departureTime: 1 });

module.exports = mongoose.models.Schedule || mongoose.model('Schedule', scheduleSchema);
