const r = require('../utils/rules');

const seatNo = (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{1,10}$/.test(v.trim()) ? null : 'Seat number is invalid.');

const C = require('../utils/constants');

const coupon = r.optional(r.text('Coupon code', 20, { min: 0, pattern: /^[A-Za-z0-9]*$/, msg: 'Coupon code can only have letters and numbers.' }));
const onlineMethod = r.oneOf('Payment method', ['upi', 'card', 'netbanking', 'wallet']);
const passenger = r.objectOf({
  name: r.text('Passenger name', 80, { min: 2 }),
  age: r.number('Passenger age', 1, 120, { integer: true }),
  gender: r.oneOf('Passenger gender', C.GENDERS),
  seatNo: r.text('Seat number', 10, { pattern: /^[A-Za-z0-9-]+$/, msg: 'Seat number is invalid.' }),
});
const contact = Object.assign(r.rule(r.objectOf({
  name: r.optional(r.text('Contact name', 80, { min: 0 })),
  phone: r.text('Mobile number', 20, { pattern: r.PHONE_RE, msg: 'Enter a valid mobile number.' }),
  email: r.optional(r.text('Email', 254, { min: 0, pattern: /^$|^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, msg: 'Enter a valid email.' })),
})), { label: 'Contact' });
const gstDetails = Object.assign(r.optional(r.rule(r.objectOf({
  gstin: r.text('GSTIN', 15, { min: 0 }),
  businessName: r.optional(r.text('Business name', 120, { min: 0 })),
}))), { label: 'GST details' });

module.exports = {
  quoteSchema: r.schema({
    scheduleId: r.objectId('Schedule'),
    travelDate: r.isoDate('Travel date'),
    seats: r.list('Seats', seatNo, { min: 1, max: 10 }),
    boardingPoint: r.optional(r.text('Boarding point', 120, { min: 0 })),
    droppingPoint: r.optional(r.text('Dropping point', 120, { min: 0 })),
    couponCode: coupon,
    phone: r.optional(r.text('Phone', 20, { min: 0 })),
    paymentMethod: r.optional(onlineMethod),
  }),
  checkoutSchema: r.schema({
    scheduleId: r.objectId('Schedule'),
    travelDate: r.isoDate('Travel date'),
    passengers: r.list('Passengers', passenger, { min: 1, max: 10 }),
    contact,
    boardingPoint: r.optional(r.text('Boarding point', 120, { min: 0 })),
    droppingPoint: r.optional(r.text('Dropping point', 120, { min: 0 })),
    couponCode: coupon,
    paymentMethod: onlineMethod,
    whatsappUpdates: r.optional(r.bool('WhatsApp updates')),
    gstInvoice: r.optional(r.bool('GST invoice')),
    gstDetails,
  }),
  cancelSchema: r.schema({
    reason: r.optional(r.text('Reason', 300, { min: 0 })),
    // Cancel only these passengers (seat labels); leave out for the whole ticket.
    seats: r.optional(r.list('Seats', (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{1,10}$/.test(v) ? null : 'seat labels are invalid.'), { min: 1, max: 10, unique: true })),
  }),
  verifyPaymentSchema: r.schema({
    razorpay_order_id: r.text('razorpay_order_id', 60, { pattern: /^order_[A-Za-z0-9]+$/, msg: 'razorpay_order_id is invalid.' }),
    razorpay_payment_id: r.text('razorpay_payment_id', 60, { pattern: /^pay_[A-Za-z0-9]+$/, msg: 'razorpay_payment_id is invalid.' }),
    razorpay_signature: r.text('razorpay_signature', 128, { pattern: /^[a-f0-9]{64}$/, msg: 'razorpay_signature is invalid.' }),
  }),
  holdSeatsSchema: r.schema({
    scheduleId: r.objectId('Schedule'),
    travelDate: r.isoDate('Travel date'),
    seats: r.list('Seats', seatNo, { min: 1, max: 10 }),
    boardingPoint: r.optional(r.text('Boarding point', 120, { min: 0 })),
    droppingPoint: r.optional(r.text('Dropping point', 120, { min: 0 })),
  }),
};
