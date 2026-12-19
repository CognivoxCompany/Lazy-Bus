const mongoose = require('mongoose');
const { ROUTE_STATUS, STOP_TYPES } = require('../utils/constants');

const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 80, default: '' },
    type: { type: String, enum: STOP_TYPES, default: 'both' },
    offsetMinutes: { type: Number, min: 0, max: 4320, default: 0 }, // minutes after departure: bus REACHES the stop
    haltMinutes: { type: Number, min: 0, max: 720, default: 0 }, // bus waits here; it LEAVES at offset + halt
    fare: { type: Number, min: 0, max: 50000, default: 0 }, // ₹ from the first stop to this one
    address: { type: String, trim: true, maxlength: 200, default: '' }, // where exactly to stand
    phone: { type: String, trim: true, maxlength: 20, default: '' }, // pickup / stop contact
    mapUrl: { type: String, trim: true, maxlength: 500, default: '' }, // Google Maps link
  },
  { _id: false }
);

const routeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 },
    fromCity: { type: String, required: true, trim: true, maxlength: 80 },
    toCity: { type: String, required: true, trim: true, maxlength: 80 },
    distanceKm: { type: Number, required: true, min: 1, max: 5000 },
    durationMinutes: { type: Number, required: true, min: 10, max: 4320 },
    departureTime: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, default: undefined }, // usual start (IST HH:mm); stop times are entered as clock times from it
    stops: { type: [stopSchema], default: [] },
    status: { type: String, enum: ROUTE_STATUS, default: 'active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

routeSchema.index({ code: 1 }, { unique: true });
routeSchema.index({ fromCity: 1, toCity: 1 });
routeSchema.index({ status: 1 });

module.exports = mongoose.models.Route || mongoose.model('Route', routeSchema);
