const mongoose = require('mongoose');
const { ROUTE_STATUS, STOP_TYPES } = require('../utils/constants');

const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 80, default: '' },
    type: { type: String, enum: STOP_TYPES, default: 'both' },
    offsetMinutes: { type: Number, min: 0, max: 4320, default: 0 }, // minutes after departure
    fare: { type: Number, min: 0, max: 50000, default: 0 }, // ₹ from the first stop to this one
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
