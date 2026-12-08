const mongoose = require('mongoose');
const { GENDERS } = require('../utils/constants');

/**
 * An online booking that is waiting for payment. Its seats are already reserved (Seat docs point to this _id).
 * When the payment is verified a Booking is created with the SAME _id, so the seats need no change.
 * Unpaid checkouts expire: their seats and coupon use are released.
 */
const checkoutSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    travelDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    boardingPoint: { type: String, default: '' },
    droppingPoint: { type: String, default: '' },
    passengers: [{
      _id: false,
      name: { type: String, required: true, trim: true, maxlength: 80 },
      age: { type: Number, required: true, min: 0, max: 120 },
      gender: { type: String, enum: GENDERS, required: true },
      seatNo: { type: String, required: true },
    }],
    seats: { type: [String], required: true },
    contact: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    },
    fare: { type: mongoose.Schema.Types.Mixed, required: true }, // same shape as Booking.fare
    paymentMethod: { type: String, enum: ['upi', 'card', 'netbanking', 'wallet'], required: true },
    whatsappUpdates: { type: Boolean, default: false },
    gstDetails: {
      gstin: { type: String, trim: true, uppercase: true, maxlength: 15, default: '' },
      businessName: { type: String, trim: true, maxlength: 120, default: '' },
    },
    // pending → paid (Booking created) | expired (seats released) | abandoned (customer went back)
    // | refund_due (money taken after the seats were lost – support refunds it)
    status: { type: String, enum: ['pending', 'paid', 'expired', 'abandoned', 'refund_due'], default: 'pending', index: true },
    expiresAt: { type: Date, required: true },
    razorpay: {
      orderId: { type: String, default: '' },
      paymentId: { type: String, default: '' },
    },
    paidAt: Date,
  },
  { timestamps: true, versionKey: false }
);

checkoutSchema.index({ status: 1, expiresAt: 1 });
checkoutSchema.index({ 'razorpay.orderId': 1 });

module.exports = mongoose.models.Checkout || mongoose.model('Checkout', checkoutSchema);
