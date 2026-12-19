const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const bookingService = require('../../services/booking.service');
const cancelRequests = require('../../services/cancelRequest.service');

exports.list = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Bookings fetched', data: await bookingService.listBookings(req.query) });
});

exports.get = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Booking fetched', data: { booking: await bookingService.getBooking(req.params.id) } });
});

exports.create = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBooking(req.body, req.user);
  sendSuccess(res, { statusCode: 201, message: 'Booking confirmed', data: { booking } });
});

exports.quote = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: req.body.couponCode ? 'Coupon applied' : 'Fare quoted', data: await bookingService.quoteBooking(req.body) });
});

exports.cancel = asyncHandler(async (req, res) => {
  const result = req.body.seats?.length
    ? await bookingService.cancelSeats(req.params.id, req.body, req.user)
    : await bookingService.cancelBooking(req.params.id, req.body, req.user);
  sendSuccess(res, { message: req.body.seats?.length ? 'Passenger(s) cancelled' : 'Booking cancelled', data: result });
});

exports.reschedule = asyncHandler(async (req, res) => {
  const result = await bookingService.rescheduleBooking(req.params.id, req.body, req.user);
  sendSuccess(res, { message: 'Booking rescheduled', data: result });
});

exports.searchTrips = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Trips fetched', data: await bookingService.searchTrips(req.query) });
});

exports.listPayments = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Payments fetched', data: await bookingService.listPayments(req.query) });
});

exports.seatMap = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw ApiError.badRequest('date query must be YYYY-MM-DD.');
  sendSuccess(res, { message: 'Seat map fetched', data: await bookingService.seatMap(req.params.id, date, {
    boarding: typeof req.query.boarding === 'string' ? req.query.boarding.trim().slice(0, 120) : '',
    dropping: typeof req.query.dropping === 'string' ? req.query.dropping.trim().slice(0, 120) : '',
  }) });
});


exports.cancelRequests = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Cancel requests fetched', data: await cancelRequests.list(req.query) });
});

exports.approveCancel = asyncHandler(async (req, res) => {
  const item = await cancelRequests.approve(req.params.id, req.body, req.user);
  sendSuccess(res, { message: item.refundAmount > 0 ? `Approved. Booking cancelled and ₹${item.refundAmount} refunded.` : 'Approved. Booking cancelled.', data: { item } });
});

exports.rejectCancel = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Request rejected. The ticket stays confirmed.', data: { item: await cancelRequests.reject(req.params.id, req.body, req.user) } });
});
