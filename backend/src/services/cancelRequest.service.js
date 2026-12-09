const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const { pagination, pageResult, escapeRegex } = require('../utils/query');
const { getSettingsDoc } = require('./settings.service');
const { getBooking, cancelBooking } = require('./booking.service');
const { customerBooking } = require('./checkout.service');
const { bookingAlerts, customerAlerts } = require('./notification.service');

/*
 * Cancellation by request: the customer asks, an admin approves or rejects.
 * Approving cancels the booking, frees the seats and refunds the money
 * (online payments go back to the original method through Razorpay).
 * The refund is the policy refund worked out when the customer asked, so a slow
 * approval never costs the customer their refund.
 */

const STATUSES = ['pending', 'approved', 'rejected', 'withdrawn'];

async function ownBooking(user, id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const b = await Booking.findOne({ _id: id, user: user._id }).select('status departureAt cancelRequest').lean();
  if (!b) throw ApiError.notFound('Booking not found.');
  return b;
}

/** Customer: ask to cancel. Only before the cancellation cut-off, one open request at a time. */
async function request(user, id, { reason } = {}) {
  const b = await ownBooking(user, id);
  if (b.status !== 'confirmed') throw ApiError.badRequest('This booking is already cancelled.');
  if (b.cancelRequest?.status === 'pending') throw ApiError.conflict('You have already asked to cancel this booking. Please wait for approval.');
  const settings = await getSettingsDoc();
  const cutoffAt = new Date(new Date(b.departureAt).getTime() - settings.cancellationCutoffHours * 3600 * 1000);
  if (new Date() > cutoffAt) {
    throw ApiError.badRequest(`Cancellation closes ${settings.cancellationCutoffHours} hours before departure. Please contact support.`);
  }
  const full = await getBooking(id);
  const done = await Booking.updateOne(
    { _id: id, user: user._id, status: 'confirmed', 'cancelRequest.status': { $ne: 'pending' } },
    {
      $set: {
        cancelRequest: {
          status: 'pending', at: new Date(),
          reason: (reason || '').trim() || 'No reason given',
          refundEstimate: full.actions.policyRefund,
        },
      },
    }
  );
  if (!done.modifiedCount) throw ApiError.conflict('You have already asked to cancel this booking. Please wait for approval.');
  const fresh = await Booking.findById(id).lean();
  await bookingAlerts.cancelRequested(fresh);
  await customerAlerts.cancelRequested(fresh);
  return { booking: await customerBooking(user, id), refundEstimate: full.actions.policyRefund };
}

/** Customer: take back an open request. */
async function withdraw(user, id) {
  await ownBooking(user, id);
  const done = await Booking.updateOne(
    { _id: id, user: user._id, 'cancelRequest.status': 'pending' },
    { $set: { 'cancelRequest.status': 'withdrawn', 'cancelRequest.decidedAt': new Date() } }
  );
  if (!done.modifiedCount) throw ApiError.badRequest('There is no open cancellation request for this booking.');
  return { booking: await customerBooking(user, id) };
}

const row = (b) => ({
  _id: b._id, bookingNo: b.bookingNo, pnr: b.pnr, status: b.status, paymentStatus: b.paymentStatus,
  paymentMethod: b.paymentMethod, channel: b.channel,
  contact: b.contact, fromCity: b.trip?.fromCity, toCity: b.trip?.toCity, operatorName: b.trip?.operatorName,
  travelDate: b.travelDate, departureTime: b.trip?.departureTime, departureAt: b.departureAt,
  seats: b.seats, total: b.fare?.total,
  request: {
    ...b.cancelRequest,
    decidedBy: b.cancelRequest?.decidedBy ? { _id: b.cancelRequest.decidedBy._id, name: `${b.cancelRequest.decidedBy.firstName || ''} ${b.cancelRequest.decidedBy.lastName || ''}`.trim() } : null,
  },
  refundAmount: b.cancellation?.refundAmount ?? null,
  refundReference: b.cancellation?.refundReference || '',
  departed: new Date(b.departureAt) <= new Date(),
});

/** Admin: GET /admin/cancel-requests?status=pending|approved|rejected|withdrawn|all&search=&page=&limit= */
async function list(q = {}) {
  const page = pagination(q);
  const status = STATUSES.includes(q.status) ? q.status : q.status === 'all' ? null : 'pending';
  const filter = status ? { 'cancelRequest.status': status } : { 'cancelRequest.status': { $in: STATUSES } };
  const s = String(q.search || '').trim();
  if (s) {
    const re = new RegExp(escapeRegex(s), 'i');
    filter.$or = [{ bookingNo: re }, { pnr: re }, { 'contact.name': re }, { 'contact.phone': re }];
  }
  const [items, total, counts] = await Promise.all([
    Booking.find(filter).sort(status === 'pending' ? { 'cancelRequest.at': 1 } : { 'cancelRequest.at': -1 })
      .skip(page.skip).limit(page.limit).populate('cancelRequest.decidedBy', 'firstName lastName').lean(),
    Booking.countDocuments(filter),
    Booking.aggregate([{ $match: { 'cancelRequest.status': { $in: STATUSES } } }, { $group: { _id: '$cancelRequest.status', n: { $sum: 1 } } }]),
  ]);
  const c = Object.fromEntries(STATUSES.map((k) => [k, 0]));
  counts.forEach((x) => { c[x._id] = x.n; });
  return { ...pageResult(items.map(row), total, page), counts: c };
}

async function pendingOf(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const b = await Booking.findById(id).lean();
  if (!b) throw ApiError.notFound('Booking not found.');
  if (b.cancelRequest?.status !== 'pending') throw ApiError.badRequest('This request is already closed. Please refresh.');
  return b;
}

/** Admin: approve → cancel the booking and refund (amount may be changed, never above what was paid). */
async function approve(id, { refundAmount, note } = {}, admin) {
  const b = await pendingOf(id);
  const refund = refundAmount !== undefined ? refundAmount : b.cancelRequest.refundEstimate || 0;
  await cancelBooking(id, { reason: `Customer request: ${b.cancelRequest.reason}`.slice(0, 300), refundAmount: refund }, admin);
  // cancelBooking already marked the request approved; keep the admin's note.
  if (note && note.trim()) await Booking.updateOne({ _id: id }, { $set: { 'cancelRequest.note': note.trim() } });
  const fresh = await Booking.findById(id).populate('cancelRequest.decidedBy', 'firstName lastName').lean();
  return row(fresh);
}

/** Admin: reject → the ticket stays confirmed; the customer is told why. */
async function reject(id, { note }, admin) {
  await pendingOf(id);
  const done = await Booking.updateOne(
    { _id: id, 'cancelRequest.status': 'pending' },
    { $set: { 'cancelRequest.status': 'rejected', 'cancelRequest.decidedAt': new Date(), 'cancelRequest.decidedBy': admin._id, 'cancelRequest.note': note.trim() } }
  );
  if (!done.modifiedCount) throw ApiError.badRequest('This request is already closed. Please refresh.');
  const fresh = await Booking.findById(id).populate('cancelRequest.decidedBy', 'firstName lastName').lean();
  await customerAlerts.cancelRejected(fresh);
  return row(fresh);
}

const pendingCount = () => Booking.countDocuments({ 'cancelRequest.status': 'pending' });

module.exports = { request, withdraw, list, approve, reject, pendingCount };
