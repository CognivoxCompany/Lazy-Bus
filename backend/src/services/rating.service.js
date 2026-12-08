const mongoose = require('mongoose');
const Rating = require('../models/Rating');
const Booking = require('../models/Booking');
const Schedule = require('../models/Schedule');
const ApiError = require('../utils/ApiError');
const { pagination, pageResult, searchFilter, enumFilter } = require('../utils/query');

/* Trip ratings & reviews: customers rate trips they travelled; Bus Details and search cards show them per bus. */

const RATE_WINDOW_DAYS = 30; // after arrival
const round1 = (n) => Math.round(n * 10) / 10;

/** When a booking can be rated: confirmed, the trip has arrived, and it is not older than the window. */
function rateWindow(b, now = new Date()) {
  const arrival = new Date(new Date(b.departureAt).getTime() + (b.trip?.durationMinutes || 0) * 60 * 1000);
  const closes = new Date(arrival.getTime() + RATE_WINDOW_DAYS * 86400 * 1000);
  return { open: b.status === 'confirmed' && arrival <= now && now <= closes, arrival, closes };
}

const reviewerName = (u) => [u.firstName, u.lastName ? `${u.lastName[0]}.` : ''].filter(Boolean).join(' ') || 'LazyBus traveller';

const publicShape = (r) => ({
  _id: r._id, rating: r.rating, comment: r.comment, tags: r.tags, reviewerName: r.reviewerName, travelDate: r.travelDate, createdAt: r.createdAt,
});

/** POST /customer/bookings/:id/rating { rating, comment?, tags? } — creates or updates the customer's rating. */
async function rateBooking(user, id, input) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const b = await Booking.findOne({ _id: id, user: user._id }).select('status departureAt travelDate trip schedule bus operator route').lean();
  if (!b) throw ApiError.notFound('Booking not found.');
  const w = rateWindow(b);
  if (b.status !== 'confirmed') throw ApiError.badRequest('Cancelled trips cannot be rated.');
  if (new Date() < w.arrival) throw ApiError.badRequest('You can rate this trip once it is completed.');
  if (!w.open) throw ApiError.badRequest(`Trips can be rated up to ${RATE_WINDOW_DAYS} days after travel.`);
  const set = {
    user: user._id, schedule: b.schedule, bus: b.bus, operator: b.operator, route: b.route, travelDate: b.travelDate,
    rating: input.rating, reviewerName: reviewerName(user),
    ...(input.comment !== undefined && { comment: input.comment.trim() }),
    ...(input.tags !== undefined && { tags: [...new Set(input.tags)] }),
  };
  const r = await Rating.findOneAndUpdate({ booking: b._id }, { $set: set }, { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }).lean();
  return { ...publicShape(r), status: r.status, bookingId: b._id };
}

async function myRating(user, id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const b = await Booking.findOne({ _id: id, user: user._id }).select('status departureAt trip').lean();
  if (!b) throw ApiError.notFound('Booking not found.');
  const r = await Rating.findOne({ booking: b._id }).lean();
  const w = rateWindow(b);
  return { rating: r ? { ...publicShape(r), status: r.status } : null, canRate: w.open, rateUntil: w.closes };
}

/** { bookingId: rating } for My Bookings cards. */
async function ratingsFor(bookingIds) {
  const rows = await Rating.find({ booking: { $in: bookingIds } }).select('booking rating').lean();
  return new Map(rows.map((r) => [String(r.booking), r.rating]));
}

/** Average + count per bus, for search cards. */
async function busStats(busIds) {
  const rows = await Rating.aggregate([
    { $match: { bus: { $in: busIds.map((x) => new mongoose.Types.ObjectId(String(x))) }, status: 'published' } },
    { $group: { _id: '$bus', avg: { $avg: '$rating' }, n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), { rating: round1(r.avg), ratingCount: r.n }]));
}

/** The Ratings & Reviews block on Bus Details: average, count, % per star, latest reviews. */
async function busSummary(busId, { reviews = 5 } = {}) {
  const bus = new mongoose.Types.ObjectId(String(busId));
  const [groups, latest] = await Promise.all([
    Rating.aggregate([{ $match: { bus, status: 'published' } }, { $group: { _id: '$rating', n: { $sum: 1 } } }]),
    Rating.find({ bus, status: 'published', $or: [{ comment: { $ne: '' } }, { 'tags.0': { $exists: true } }] })
      .sort({ createdAt: -1 }).limit(reviews).lean(),
  ]);
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  groups.forEach((g) => { breakdown[g._id] = g.n; });
  const count = groups.reduce((a, g) => a + g.n, 0);
  const sum = groups.reduce((a, g) => a + g._id * g.n, 0);
  return {
    average: count ? round1(sum / count) : null,
    count,
    breakdown,
    percent: Object.fromEntries(Object.entries(breakdown).map(([k, v]) => [k, count ? Math.round((v / count) * 100) : 0])),
    reviews: latest.map(publicShape),
  };
}

/** GET /public/trips/:scheduleId/reviews?page=&limit=&stars= — "View all reviews". */
async function scheduleReviews(scheduleId, q) {
  if (!mongoose.isValidObjectId(scheduleId)) throw ApiError.notFound('Trip not found.');
  const s = await Schedule.findById(scheduleId).select('bus').lean();
  if (!s) throw ApiError.notFound('Trip not found.');
  const page = pagination(q);
  const stars = q.stars ? Number(q.stars) : null;
  if (stars !== null && ![1, 2, 3, 4, 5].includes(stars)) throw ApiError.badRequest('stars must be 1 to 5.');
  const filter = { bus: s.bus, status: 'published', ...(stars && { rating: stars }) };
  const [items, total, summary] = await Promise.all([
    Rating.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit).lean(),
    Rating.countDocuments(filter),
    busSummary(s.bus, { reviews: 0 }),
  ]);
  const { reviews, ...head } = summary;
  return { ...pageResult(items.map(publicShape), total, page), summary: head };
}

/* -------------------------------- Admin -------------------------------- */

/** GET /admin/ratings?status=&stars=&search= */
async function adminList(q) {
  const page = pagination(q);
  const status = enumFilter(q.status, ['published', 'hidden'], 'status');
  const stars = q.stars ? Number(q.stars) : null;
  if (stars !== null && ![1, 2, 3, 4, 5].includes(stars)) throw ApiError.badRequest('stars must be 1 to 5.');
  const filter = { ...(status && { status }), ...(stars && { rating: stars }), ...searchFilter(q.search, ['comment', 'reviewerName']) };
  const [items, total, avg] = await Promise.all([
    Rating.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit)
      .populate('bus', 'name regNo').populate('operator', 'name').populate('booking', 'bookingNo pnr')
      .populate('route', 'code fromCity toCity').populate('user', 'firstName lastName email').lean(),
    Rating.countDocuments(filter),
    Rating.aggregate([{ $match: { status: 'published' } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]),
  ]);
  return { ...pageResult(items, total, page), summary: { average: avg[0] ? round1(avg[0].avg) : null, published: avg[0]?.n || 0 } };
}

/** PATCH /admin/ratings/:id { status } — hide an abusive review (or show it again). */
async function adminSetStatus(id, { status }) {
  const r = mongoose.isValidObjectId(id) ? await Rating.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean() : null;
  if (!r) throw ApiError.notFound('Rating not found.');
  return r;
}

module.exports = { rateWindow, rateBooking, myRating, ratingsFor, busStats, busSummary, scheduleReviews, adminList, adminSetStatus, RATE_WINDOW_DAYS };
