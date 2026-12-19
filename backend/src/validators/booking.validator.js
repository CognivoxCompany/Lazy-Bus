const r = require('../utils/rules');
const C = require('../utils/constants');

const passengerRules = {
  name: r.text('Passenger name', 80, { min: 2 }),
  age: r.number('Passenger age', 0, 120, { integer: true }),
  gender: r.oneOf('Passenger gender', C.GENDERS),
  seatNo: r.text('Seat number', 10, { pattern: /^[A-Za-z0-9-]+$/, msg: 'Seat number is invalid.' }),
};
const contactCheck = r.objectOf({
  name: r.text('Contact name', 80, { min: 2 }),
  phone: r.text('Contact phone', 20, { pattern: r.PHONE_RE, msg: 'Enter a valid contact phone.' }),
  email: r.optional(r.text('Contact email', 254, { min: 0, pattern: r.EMAIL_RE, msg: 'Enter a valid contact email.' })),
});

module.exports = {
  createBookingSchema: r.schema({
    scheduleId: r.objectId('Schedule'),
    travelDate: r.isoDate('Travel date'),
    passengers: r.list('Passengers', r.objectOf(passengerRules), { min: 1, max: 10 }),
    contact: Object.assign(r.rule(contactCheck), { label: 'Contact' }),
    boardingPoint: r.optional(r.text('Boarding point', 120, { min: 0 })),
    droppingPoint: r.optional(r.text('Dropping point', 120, { min: 0 })),
    paymentMethod: r.oneOf('Payment method', C.PAYMENT_METHODS),
    paymentReference: r.optional(r.text('Payment reference', 100, { min: 0 })),
    couponCode: r.optional(r.text('Coupon code', 20, { min: 0, pattern: /^[A-Za-z0-9]*$/, msg: 'Coupon code can only have letters and numbers.' })),
  }),
  quoteBookingSchema: r.schema({
    scheduleId: r.objectId('Schedule'),
    travelDate: r.isoDate('Travel date'),
    seatCount: r.number('Seat count', 1, 10, { integer: true }),
    seats: r.optional(r.list('Seats', (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{1,10}$/.test(v.trim()) ? null : 'Seat number is invalid.'), { max: 10 })),
    boardingPoint: r.optional(r.text('Boarding point', 120, { min: 0 })),
    droppingPoint: r.optional(r.text('Dropping point', 120, { min: 0 })),
    couponCode: r.optional(r.text('Coupon code', 20, { min: 0, pattern: /^[A-Za-z0-9]*$/, msg: 'Coupon code can only have letters and numbers.' })),
    phone: r.optional(r.text('Phone', 20, { min: 0 })),
    paymentMethod: r.optional(r.oneOf('Payment method', C.PAYMENT_METHODS)),
  }),
  rescheduleBookingSchema: r.schema({
    scheduleId: r.objectId('Schedule'),
    travelDate: r.isoDate('Travel date'),
    seats: r.list('Seats', (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{1,10}$/.test(v.trim()) ? null : 'Seat number is invalid.'), { min: 1, max: 10 }),
    reason: r.optional(r.text('Reason', 300, { min: 0 })),
    paymentMethod: r.optional(r.oneOf('Payment method', C.PAYMENT_METHODS)),
    paymentReference: r.optional(r.text('Payment reference', 100, { min: 0 })),
  }),
  approveCancelSchema: r.schema({
    refundAmount: r.optional(r.number('Refund amount', 0, 1_000_000)),
    note: r.optional(r.text('Note', 300, { min: 0 })),
  }),
  rejectCancelSchema: r.schema({
    note: r.text('Reason for the customer', 300, { min: 3 }),
  }),
  cancelBookingSchema: r.schema({
    reason: r.text('Cancellation reason', 300, { min: 3 }),
    refundAmount: r.optional(r.number('Refund amount', 0, 1_000_000)),
    // Only these passengers (seat labels); leave out to cancel the whole booking.
    seats: r.optional(r.list('Seats', (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{1,10}$/.test(v) ? null : 'seat labels may use letters, digits and - (max 10).'), { min: 1, max: 10, unique: true })),
  }),
};
