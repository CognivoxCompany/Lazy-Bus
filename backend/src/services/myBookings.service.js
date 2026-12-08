const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const { pagination, searchFilter, enumFilter, pageResult } = require('../utils/query');
const { addDays } = require('../utils/time');
const { getSettingsDoc } = require('./settings.service');
const { cancelBooking } = require('./booking.service');
const { customerBooking } = require('./checkout.service');
const { rateWindow, ratingsFor } = require('./rating.service');

/* Customer app: My Bookings tabs, Booking History and cancelling a ticket. Only the customer's own bookings. */

const VIEWS = ['all', 'upcoming', 'completed', 'cancelled'];
const SORTS = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, travel: { departureAt: 1 }, travel_desc: { departureAt: -1 } };

function viewFilter(view, now) {
  if (view === 'upcoming') return { status: 'confirmed', departureAt: { $gt: now } };
  if (view === 'completed') return { status: 'confirmed', departureAt: { $lte: now } };
  if (view === 'cancelled') return { status: 'cancelled' };
  return {};
}

const hhmm = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/** One card in My Bookings / Booking History. */
function card(b, now, cutoffHours, ratings = new Map()) {
  const dep = Number(b.trip.departureTime.slice(0, 2)) * 60 + Number(b.trip.departureTime.slice(3));
  const arr = dep + (b.trip.durationMinutes || 0);
  const departed = new Date(b.departureAt) <= now;
  const cutoffAt = new Date(new Date(b.departureAt).getTime() - cutoffHours * 3600 * 1000);
  return {
    _id: b._id, bookingNo: b.bookingNo, pnr: b.pnr,
    view: b.status === 'cancelled' ? 'cancelled' : departed ? 'completed' : 'upcoming',
    status: b.status, paymentStatus: b.paymentStatus,
    operatorName: b.trip.operatorName, busType: b.trip.busType,
    fromCity: b.trip.fromCity, toCity: b.trip.toCity, boardingPoint: b.boardingPoint, droppingPoint: b.droppingPoint,
    travelDate: b.travelDate, departureTime: b.trip.departureTime,
    arrivalDate: addDays(b.travelDate, Math.floor(arr / 1440)), arrivalTime: hhmm(arr), durationMinutes: b.trip.durationMinutes || 0,
    seats: b.seats, passengers: b.passengers.length,
    amount: b.fare.total, refundAmount: b.cancellation?.refundAmount || 0,
    canCancel: b.status === 'confirmed' && !departed && now <= cutoffAt,
    myRating: ratings.get(String(b._id)) || null,
    canRate: rateWindow(b, now).open,
    createdAt: b.createdAt,
  };
}

/** GET /customer/bookings?view=all|upcoming|completed|cancelled&search=&sort=newest|oldest|travel|travel_desc&page=&limit= */
async function list(user, q) {
  const now = new Date();
  const view = enumFilter(q.view, VIEWS, 'view') || 'all';
  const sortKey = q.sort ? String(q.sort) : (view === 'upcoming' ? 'travel' : 'newest');
  if (!SORTS[sortKey]) throw ApiError.badRequest(`sort must be one of: ${Object.keys(SORTS).join(', ')}.`);
  const page = pagination(q);
  const filter = {
    user: user._id, ...viewFilter(view, now),
    ...searchFilter(q.search, ['bookingNo', 'pnr', 'trip.fromCity', 'trip.toCity', 'trip.operatorName']),
  };
  const [items, total, countsRow, settings] = await Promise.all([
    Booking.find(filter).sort(SORTS[sortKey]).skip(page.skip).limit(page.limit).lean(),
    Booking.countDocuments(filter),
    stats(user._id, now),
    getSettingsDoc(),
  ]);
  const { totalSpent, ...counts } = countsRow;
  const ratings = await ratingsFor(items.map((b) => b._id));
  return {
    ...pageResult(items.map((b) => card(b, now, settings.cancellationCutoffHours, ratings)), total, page),
    counts, totalSpent, view, sort: sortKey,
  };
}

/** Booking counts for one customer (My Bookings tabs, Profile stats). */
async function stats(userId, now = new Date()) {
  const [c = { all: 0, upcoming: 0, completed: 0, cancelled: 0, spent: 0 }] = await Booking.aggregate([
    { $match: { user: userId } },
    { $group: {
      _id: null,
      all: { $sum: 1 },
      upcoming: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'confirmed'] }, { $gt: ['$departureAt', now] }] }, 1, 0] } },
      completed: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'confirmed'] }, { $lte: ['$departureAt', now] }] }, 1, 0] } },
      cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
      spent: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$fare.total', 0] } },
    } },
  ]);
  return { all: c.all, upcoming: c.upcoming, completed: c.completed, cancelled: c.cancelled, totalSpent: Math.round((c.spent || 0) * 100) / 100 };
}

/**
 * Customer cancels their own ticket. Allowed only before the cancellation cut-off; refund = policy refund
 * (amount paid minus the convenience fee). Online payments are refunded to the original method via Razorpay.
 */
async function cancel(user, id, { reason } = {}) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const b = await Booking.findOne({ _id: id, user: user._id }).select('status departureAt').lean();
  if (!b) throw ApiError.notFound('Booking not found.');
  if (b.status !== 'confirmed') throw ApiError.badRequest('This booking is already cancelled.');
  const settings = await getSettingsDoc();
  const cutoffAt = new Date(new Date(b.departureAt).getTime() - settings.cancellationCutoffHours * 3600 * 1000);
  if (new Date() > cutoffAt) {
    throw ApiError.badRequest(`Cancellation closes ${settings.cancellationCutoffHours} hours before departure. Please contact support.`);
  }
  const r = await cancelBooking(id, { reason: (reason || '').trim() || 'Cancelled by customer' }, user);
  return { booking: await customerBooking(user, id), refundAmount: r.policyRefund };
}

module.exports = { list, cancel, stats };
