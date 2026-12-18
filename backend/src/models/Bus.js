const mongoose = require('mongoose');
const { BUS_STATUS, BUS_TYPES, AMENITIES } = require('../utils/constants');
const ApiError = require('../utils/ApiError');
const { defaultLabels, isMixedType, isBerthLabel } = require('../utils/seatLayout');

const busSchema = new mongoose.Schema(
  {
    operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    regNo: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 }, // stored without spaces
    type: { type: String, enum: BUS_TYPES, required: true },
    totalSeats: { type: Number, required: true, min: 1, max: 60 }, // seats + berths
    // Seater + Sleeper buses: how many of totalSeats are upper-deck sleeper berths (0 for other types).
    sleeperSeats: { type: Number, min: 0, max: 59, default: 0 },
    // Bookable seat labels; defaults to "1".."totalSeats" (Seater + Sleeper: "1".."n" then "U1".."Um").
    seatNumbers: { type: [String], default: undefined },
    model: { type: String, trim: true, maxlength: 60, default: '' },
    year: { type: Number, min: 1990, max: 2100 },
    color: { type: String, trim: true, maxlength: 40, default: '' },
    amenities: { type: [{ type: String, enum: AMENITIES }], default: [] },
    gpsTracking: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    imageUrl: { type: String, trim: true, default: '' },
    imagePublicId: { type: String, trim: true, default: '', select: false },
    status: { type: String, enum: BUS_STATUS, default: 'active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

busSchema.pre('validate', function normalise(next) {
  if (this.regNo) this.regNo = this.regNo.replace(/[\s-]+/g, '').toUpperCase();
  if (isMixedType(this.type)) {
    if (!(this.sleeperSeats >= 1) || this.sleeperSeats >= this.totalSeats) {
      return next(ApiError.badRequest('A Seater + Sleeper bus needs at least 1 seat and 1 sleeper berth.'));
    }
  } else {
    this.sleeperSeats = 0;
  }
  const berths = (this.seatNumbers || []).filter(isBerthLabel).length;
  if (!this.seatNumbers || this.seatNumbers.length !== this.totalSeats || (isMixedType(this.type) && berths !== this.sleeperSeats)) {
    this.seatNumbers = defaultLabels(this);
  }
  next();
});
busSchema.index({ regNo: 1 }, { unique: true });
busSchema.index({ status: 1 });

module.exports = mongoose.models.Bus || mongoose.model('Bus', busSchema);
