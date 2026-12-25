const mongoose = require('mongoose');
const { BOOKING_STATUS, PAYMENT_STATUS, PAYMENT_METHODS, BOOKING_CHANNELS, GENDERS } = require('../utils/constants');

const passengerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    age: { type: Number, required: true, min: 0, max: 120 },
    gender: { type: String, enum: GENDERS, required: true },
    seatNo: { type: String, required: true, trim: true, maxlength: 10 },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingNo: { type: String, required: true },
    pnr: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // set when booked by a registered customer
    contact: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    },

    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true, index: true },
    bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
    operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator', required: true, index: true },
    // Snapshot so the ticket stays correct even if the route/bus is edited later.
    trip: {
      fromCity: String,
      toCity: String,
      operatorName: String,
      busName: String,
      busRegNo: String,
      busType: String,
      departureTime: String,
      durationMinutes: Number,
    },
    travelDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    departureAt: { type: Date, required: true }, // the bus leaves its first stop
    boardAt: { type: Date, default: null }, // it leaves the customer's boarding stop
    boardingPoint: { type: String, trim: true, maxlength: 120, default: '' },
    droppingPoint: { type: String, trim: true, maxlength: 120, default: '' },
    passengers: { type: [passengerSchema], required: true },
    // Online bookings: options the customer picked on the Passenger Details screen.
    whatsappUpdates: { type: Boolean, default: false },
    gstDetails: {
      gstin: { type: String, trim: true, uppercase: true, maxlength: 15, default: '' },
      businessName: { type: String, trim: true, maxlength: 120, default: '' },
    },
    seats: { type: [String], required: true },

    fare: {
      seatFare: { type: Number, required: true },
      sleeperFare: Number, // Seater + Sleeper buses: fare of one berth
      baseFare: Number, // schedule fare before rules/surge
      fareRule: { type: String, default: '' }, // name of the rule applied, if any
      surgePercent: { type: Number, default: 0 },
      seatTotal: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      couponCode: { type: String, default: '' },
      coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', default: null },
      // How the discount was worked out, kept so a reschedule can re-apply it on the new fare.
      couponRule: { discountType: String, discountValue: Number, maxDiscount: Number },
      convenienceFee: { type: Number, default: 0 },
      gstRate: { type: Number, default: 0 },
      gst: { type: Number, default: 0 },
      total: { type: Number, required: true },
    },

    status: { type: String, enum: BOOKING_STATUS, default: 'confirmed' },
    paymentStatus: { type: String, enum: PAYMENT_STATUS, default: 'paid' },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    channel: { type: String, enum: BOOKING_CHANNELS, default: 'online' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Set while an online refund is being sent to Razorpay, so a double click cannot refund twice.
    refundLockAt: { type: Date, default: null },
    reminderSentAt: { type: Date, default: null }, // "your bus leaves in 2 hours" push sent
    cancellation: {
      at: Date,
      by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reason: { type: String, trim: true, maxlength: 300 },
      refundAmount: Number,
      refundReference: { type: String, default: '' }, // Razorpay refund id for online payments
    },

    // Customer asked to cancel; an admin approves (then the booking is cancelled and refunded) or rejects it.
    cancelRequest: {
      status: { type: String, enum: ['pending', 'approved', 'rejected', 'withdrawn'], default: undefined },
      at: Date,
      reason: { type: String, trim: true, maxlength: 300 },
      refundEstimate: Number, // policy refund when the customer asked
      seats: { type: [String], default: undefined }, // only these passengers (partial cancel); empty = whole booking
      decidedAt: Date,
      decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      note: { type: String, trim: true, maxlength: 300 }, // admin's note to the customer
    },

    // Passengers cancelled out of a booking that is still running (partial cancel).
    cancelledPassengers: {
      type: [{
        _id: false, name: String, age: Number, gender: String, seatNo: String,
        at: Date, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, reason: String, refundAmount: Number,
      }],
      default: [],
    },

    // Every change of trip/date/seats, oldest first.
    reschedules: [
      new mongoose.Schema(
        {
          at: { type: Date, default: Date.now },
          by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
          reason: { type: String, trim: true, maxlength: 300 },
          from: { schedule: mongoose.Schema.Types.ObjectId, travelDate: String, departureTime: String, busRegNo: String, seats: [String] },
          to: { schedule: mongoose.Schema.Types.ObjectId, travelDate: String, departureTime: String, busRegNo: String, seats: [String] },
          fareDifference: Number, // + collected from customer, - refunded
        },
        { _id: false }
      ),
    ],
  },
  { timestamps: true, versionKey: false }
);

bookingSchema.index({ bookingNo: 1 }, { unique: true });
bookingSchema.index({ pnr: 1 }, { unique: true });
bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });
bookingSchema.index({ schedule: 1, travelDate: 1 });
bookingSchema.index({ 'contact.phone': 1 });

bookingSchema.index({ 'cancelRequest.status': 1, 'cancelRequest.at': -1 }, { partialFilterExpression: { 'cancelRequest.status': { $type: 'string' } } });
bookingSchema.index({ 'fare.coupon': 1, createdAt: -1 }, { partialFilterExpression: { 'fare.coupon': { $type: 'objectId' } } });

module.exports = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
