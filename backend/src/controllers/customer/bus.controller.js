const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const { loadTrip } = require('../../services/booking.service');
const { getSettingsDoc } = require('../../services/settings.service');
const seatLock = require('../../services/seatLock.service');
const { findByStops } = require('../../utils/segment');

function tripQuery(q) {
  if (!mongoose.isValidObjectId(q.scheduleId)) throw ApiError.badRequest('scheduleId is invalid.');
  if (typeof q.travelDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(q.travelDate)) throw ApiError.badRequest('travelDate must be YYYY-MM-DD.');
  return { scheduleId: q.scheduleId, travelDate: q.travelDate };
}

/** POST /customer/seat-holds – hold the picked seats while the customer fills details and pays. */
exports.holdSeats = asyncHandler(async (req, res) => {
  const { scheduleId, travelDate } = req.body;
  const trip = await loadTrip(scheduleId, travelDate, { boarding: req.body.boardingPoint, dropping: req.body.droppingPoint });
  const settings = await getSettingsDoc();
  const seats = req.body.seats.map((s) => s.trim());
  // The part of the route the customer rides (older apps send no stops → the whole route).
  const seg = req.body.boardingPoint || req.body.droppingPoint ? findByStops(trip.route, req.body.boardingPoint, req.body.droppingPoint) : null;
  const hold = await seatLock.holdSeats(req.user._id, trip, travelDate, seats, settings.maxSeatsPerBooking, seg);
  sendSuccess(res, { message: `Seats held for ${hold.holdMinutes} minutes`, data: { hold } });
});

/** GET /customer/seat-holds?scheduleId=&travelDate= */
exports.myHold = asyncHandler(async (req, res) => {
  const { scheduleId, travelDate } = tripQuery(req.query);
  sendSuccess(res, { message: 'Hold fetched', data: { hold: await seatLock.myHold(req.user._id, scheduleId, travelDate) } });
});

/** DELETE /customer/seat-holds?scheduleId=&travelDate= – the customer went back / changed their mind. */
exports.releaseHold = asyncHandler(async (req, res) => {
  const { scheduleId, travelDate } = tripQuery(req.query);
  sendSuccess(res, { message: 'Seats released', data: await seatLock.releaseHold(req.user._id, scheduleId, travelDate) });
});
