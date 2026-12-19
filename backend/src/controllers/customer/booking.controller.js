const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const checkout = require('../../services/checkout.service');
const myBookings = require('../../services/myBookings.service');

/* Customer app booking flow: Booking Summary → Payment → Success / E-Ticket. */

exports.quote = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Fare calculated', data: await checkout.quote(req.user, req.body) });
});

exports.createCheckout = asyncHandler(async (req, res) => {
  sendSuccess(res, { statusCode: 201, message: `Seats reserved. Complete the payment within ${checkout.PAY_MINUTES} minutes.`, data: await checkout.createCheckout(req.user, req.body) });
});

exports.getCheckout = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Checkout fetched', data: { checkout: await checkout.getCheckout(req.user, req.params.id) } });
});

exports.abandon = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Seats released', data: { checkout: await checkout.abandon(req.user, req.params.id) } });
});

exports.verifyPayment = asyncHandler(async (req, res) => {
  const r = await checkout.verifyPayment(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Payment successful. Your booking is confirmed.', data: r });
});

exports.getBooking = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Booking fetched', data: { booking: await checkout.customerBooking(req.user, req.params.id) } });
});

/* My Bookings / Booking History */

exports.listBookings = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Bookings fetched', data: await myBookings.list(req.user, req.query) });
});

exports.cancelBooking = asyncHandler(async (req, res) => {
  const r = await myBookings.cancel(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    message: r.autoApproved ? 'Cancelled. Your refund is on its way.' : 'Cancellation request sent. We will tell you as soon as it is approved.',
    data: { booking: r.booking, refundAmount: r.refundEstimate, refundEstimate: r.refundEstimate, requested: !r.autoApproved, cancelled: Boolean(r.autoApproved) },
  });
});

exports.withdrawCancel = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Cancellation request withdrawn. Your ticket stays confirmed.', data: await myBookings.withdrawCancel(req.user, req.params.id) });
});
