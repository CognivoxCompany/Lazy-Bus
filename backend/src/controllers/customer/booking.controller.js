const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const checkout = require('../../services/checkout.service');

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
