const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Route = require('../models/Route');
const Bus = require('../models/Bus');
const Operator = require('../models/Operator');
const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');
const { pagination, pageResult, searchFilter, enumFilter, escapeRegex } = require('../utils/query');
const { todayIST } = require('../utils/time');
const push = require('./push.service');
const PushToken = require('../models/PushToken');

const ALERT_TTL_DAYS = 90;
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** Record a system alert. Never throws: a failed alert must not break the action that caused it. */
async function alert({ type = 'system', title, message, link = '', booking = null, by = null }) {
  try {
    await Notification.create({
      kind: 'alert', type, title, message, link, booking, createdBy: by,
      readBy: by ? [by] : [], // the admin who did it does not need to be told
      expiresAt: new Date(Date.now() + ALERT_TTL_DAYS * 86400 * 1000),
    });
  } catch (e) {
    console.error('[notification] alert failed:', e.message);
  }
}

const route = (b) => `${b.trip?.fromCity} → ${b.trip?.toCity}`;
const bookingAlerts = {
  created: (b, by) => alert({
    type: 'booking_new', by, booking: b._id, link: `/admin/bookings?id=${b._id}`,
    title: `New booking ${b.bookingNo}`,
    message: `${b.contact?.name} • ${route(b)} on ${b.travelDate} • ${b.seats.length} seat(s) • ${inr(b.fare?.total)}${b.fare?.couponCode ? ` (coupon ${b.fare.couponCode})` : ''}`,
  }),
  cancelRequested: (b) => alert({
    type: 'cancel_request', booking: b._id, link: `/admin/bookings/cancel-requests?search=${b.bookingNo}`,
    title: `Cancel request for ${b.bookingNo}`,
    message: `${b.contact?.name} • ${route(b)} on ${b.travelDate} • refund ${inr(b.cancelRequest?.refundEstimate)}${b.cancelRequest?.reason ? ` • "${b.cancelRequest.reason}"` : ''}`,
  }),
  cancelled: (b, refund, by) => alert({
    type: 'booking_cancelled', by, booking: b._id, link: `/admin/bookings?id=${b._id}`,
    title: `Booking ${b.bookingNo} cancelled`,
    message: `${b.contact?.name} • ${route(b)} on ${b.travelDate} • refund ${inr(refund)}${b.cancellation?.reason ? ` • "${b.cancellation.reason}"` : ''}`,
  }),
  rescheduled: (b, diff, by) => alert({
    type: 'booking_rescheduled', by, booking: b._id, link: `/admin/bookings?id=${b._id}`,
    title: `Booking ${b.bookingNo} rescheduled`,
    message: `${b.contact?.name} • now ${b.travelDate} at ${b.trip?.departureTime}, seats ${b.seats.join(', ')}${diff ? ` • fare difference ${diff > 0 ? '+' : '−'}${inr(Math.abs(diff))}` : ''}`,
  }),
};

/** Called after a coupon use is taken; alerts once when the last use is gone. */
async function couponLimitCheck(couponId, by) {
  const c = await Coupon.findById(couponId).select('code usageLimit usedCount').lean();
  if (c && c.usageLimit > 0 && c.usedCount === c.usageLimit) {
    await alert({ type: 'coupon_limit', by: null, link: '/admin/coupons', title: `Coupon ${c.code} used up`, message: `All ${c.usageLimit} uses of ${c.code} are taken. Raise the limit or switch it off.` });
  }
}

const shape = (n, adminId) => {
  const { readBy, ...rest } = n;
  return { ...rest, read: readBy.some((id) => String(id) === String(adminId)) };
};

async function list(q, adminId) {
  const page = pagination(q);
  const kind = enumFilter(q.kind, ['alert', 'broadcast'], 'Kind');
  // Per-customer messages (kind 'customer') belong to the customer app, not the admin list.
  const filter = { kind: kind || { $in: ['alert', 'broadcast'] }, ...searchFilter(q.search, ['title', 'message']) };
  if (q.unread === 'true' || q.unread === '1') filter.readBy = { $ne: adminId };
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit)
      .populate('createdBy', 'firstName lastName').populate('audience.route', 'code fromCity toCity').lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ kind: 'alert', readBy: { $ne: adminId } }),
  ]);
  return { ...pageResult(items.map((n) => shape(n, adminId)), total, page), summary: { unread } };
}

async function markRead({ ids, all }, adminId) {
  const filter = all ? { kind: 'alert', readBy: { $ne: adminId } } : { _id: { $in: (ids || []).filter((id) => mongoose.isValidObjectId(id)) } };
  if (!all && !filter._id.$in.length) throw ApiError.badRequest('Pick at least one notification.');
  const r = await Notification.updateMany(filter, { $addToSet: { readBy: adminId } });
  return { updated: r.modifiedCount };
}

async function remove(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Notification not found.');
  const n = await Notification.findByIdAndDelete(id);
  if (!n) throw ApiError.notFound('Notification not found.');
}

/* ------------------------- Customer app messages ------------------------- */

const CUSTOMER_TTL_DAYS = 180;
const FEED_DAYS = 60;
const TABS = {
  booking: ['booking_confirmed', 'cancel_requested', 'cancel_rejected', 'booking_cancelled', 'booking_rescheduled'],
  offer: ['offer', 'referral_reward'],
  update: ['announcement', 'service_update', 'support_update'],
};
const tabOf = (type) => Object.keys(TABS).find((t) => TABS[t].includes(type)) || 'update';

/** A message for one customer. Never throws: the booking action that caused it must not fail. */
async function notifyCustomer(user, { type, title, message, booking = null }) {
  const userId = user?._id || user;
  if (!userId) return;
  try {
    const n = await Notification.create({
      kind: 'customer', user: userId, type, title, message, booking,
      expiresAt: new Date(Date.now() + CUSTOMER_TTL_DAYS * 86400 * 1000),
    });
    // Phone notification too; not awaited so the booking action is not slowed down.
    push.sendToUsers([userId], {
      title, body: message,
      data: { notificationId: n._id, type, tab: tabOf(type), bookingId: booking || '' },
    });
  } catch (e) {
    console.error('[notification] customer message failed:', e.message);
  }
}

const trip = (b) => `${b.trip?.fromCity} → ${b.trip?.toCity} on ${b.travelDate} at ${b.trip?.departureTime}`;
const customerAlerts = {
  confirmed: (b) => notifyCustomer(b.user, {
    type: 'booking_confirmed', booking: b._id, title: 'Booking confirmed ✅',
    message: `Your ticket ${trip(b)} is confirmed. PNR ${b.pnr}, seat(s) ${b.seats.join(', ')}.`,
  }),
  cancelRequested: (b) => notifyCustomer(b.user, {
    type: 'cancel_requested', booking: b._id, title: `Cancellation requested for ${b.bookingNo}`,
    message: `We got your request to cancel ${trip(b)}. You will be told as soon as it is approved.`,
  }),
  cancelRejected: (b) => notifyCustomer(b.user, {
    type: 'cancel_rejected', booking: b._id, title: `Cancellation not approved for ${b.bookingNo}`,
    message: `Your ticket ${trip(b)} is still confirmed.${b.cancelRequest?.note ? ` Reason: ${b.cancelRequest.note}` : ''}`,
  }),
  cancelled: (b, refund, tripReason = '') => notifyCustomer(b.user, {
    type: 'booking_cancelled', booking: b._id, title: tripReason ? `Bus cancelled: ${b.bookingNo}` : `Booking ${b.bookingNo} cancelled`,
    message: `${tripReason ? `Sorry! The bus ${trip(b)} has been cancelled by the operator (${tripReason}).` : `Your ticket ${trip(b)} is cancelled.`}${refund > 0 ? ` Refund of ${inr(refund)} will reach your original payment method in 5–7 working days.` : ' No refund applies to this cancellation.'}`,
  }),
  partCancelled: (b, seats, refund) => notifyCustomer(b.user, {
    type: 'booking_cancelled', booking: b._id, title: `Seat(s) ${seats.join(', ')} cancelled`,
    message: `Seat(s) ${seats.join(', ')} of your ticket ${trip(b)} are cancelled; the other seat(s) ${b.seats.join(', ')} stay confirmed.${refund > 0 ? ` Refund of ${inr(refund)} will reach your original payment method in 5–7 working days.` : ''}`,
  }),
  delayed: (b, minutes, note) => notifyCustomer(b.user, {
    type: 'service_update', booking: b._id, title: `Bus running ${minutes} min late`,
    message: `Your bus ${trip(b)} is running about ${minutes} minutes late.${note ? ` ${note}` : ''} Please reach your boarding point accordingly.`,
  }),
  reminder: (b, at, place) => notifyCustomer(b.user, {
    type: 'service_update', booking: b._id, title: `Your bus leaves at ${at} ⏰`,
    message: `Reminder: ${b.trip?.fromCity} → ${b.trip?.toCity}, PNR ${b.pnr}, seat(s) ${b.seats.join(', ')}. Please be at ${place} 15 minutes early.`,
  }),
  rescheduled: (b) => notifyCustomer(b.user, {
    type: 'booking_rescheduled', booking: b._id, title: `Booking ${b.bookingNo} rescheduled`,
    message: `Your trip is now ${trip(b)}, seat(s) ${b.seats.join(', ')}.`,
  }),
};

/** What one customer sees: their own messages, broadcasts to everyone, and broadcasts for routes they booked. */
async function feedFilter(user) {
  const routes = await Booking.distinct('route', { user: user._id });
  return {
    createdAt: { $gte: new Date(Date.now() - FEED_DAYS * 86400 * 1000) },
    $or: [
      { kind: 'customer', user: user._id },
      { kind: 'broadcast', 'audience.type': { $ne: 'route' } },
      { kind: 'broadcast', 'audience.type': 'route', 'audience.route': { $in: routes } },
    ],
  };
}

/** GET /customer/notifications?tab=all|booking|offer|update&unread=true&page=&limit= */
async function customerList(user, q) {
  const page = pagination(q);
  const tab = enumFilter(q.tab, ['all', ...Object.keys(TABS)], 'tab') || 'all';
  const base = await feedFilter(user);
  const filter = { ...base, ...(tab !== 'all' && { type: { $in: TABS[tab] } }) };
  if (q.unread === 'true' || q.unread === '1') filter.readBy = { $ne: user._id };
  const [items, total, groups] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit)
      .select('kind type title message booking readBy createdAt').lean(),
    Notification.countDocuments(filter),
    Notification.aggregate([
      { $match: base },
      { $group: { _id: '$type', n: { $sum: 1 }, unread: { $sum: { $cond: [{ $in: [user._id, '$readBy'] }, 0, 1] } } } },
    ]),
  ]);
  const counts = { all: 0, booking: 0, offer: 0, update: 0 };
  let unread = 0;
  groups.forEach((g) => { counts.all += g.n; counts[tabOf(g._id)] += g.n; unread += g.unread; });
  const shaped = items.map(({ readBy, kind, booking, ...n }) => ({
    ...n, tab: tabOf(n.type), bookingId: booking || null, read: readBy.some((id) => String(id) === String(user._id)),
  }));
  return { ...pageResult(shaped, total, page), counts, unread, tab };
}

/** POST /customer/notifications/read { ids } or { all: true } */
async function customerMarkRead(user, { ids, all }) {
  const base = await feedFilter(user);
  const valid = (ids || []).filter((id) => mongoose.isValidObjectId(id));
  if (!all && !valid.length) throw ApiError.badRequest('Pick at least one notification.');
  const filter = all ? { ...base, readBy: { $ne: user._id } } : { ...base, _id: { $in: valid } };
  const r = await Notification.updateMany(filter, { $addToSet: { readBy: user._id } });
  return { updated: r.modifiedCount };
}

async function customerUnreadCount(user) {
  return Notification.countDocuments({ ...(await feedFilter(user)), readBy: { $ne: user._id } });
}

/** Customers a broadcast reaches: all active customers, or people with an upcoming trip on one route. */
async function audienceCount({ audience = 'all', route: routeId }) {
  if (audience === 'route') {
    if (!routeId || !mongoose.isValidObjectId(routeId)) throw ApiError.badRequest('Pick a route.');
    if (!(await Route.exists({ _id: routeId }))) throw ApiError.badRequest('Selected route does not exist.');
    const phones = await Booking.distinct('contact.phone', { route: routeId, status: 'confirmed', travelDate: { $gte: todayIST() } });
    return phones.length;
  }
  return User.countDocuments({ role: 'customer', status: 'active' });
}

/** Save an announcement for customers. Push / SMS delivery comes with the customer app; it reads these. */
async function broadcast(input, adminId) {
  const audience = input.audience || 'all';
  const recipients = await audienceCount({ audience, route: input.route });
  const n = await Notification.create({
    kind: 'broadcast', type: input.type || 'announcement', title: input.title.trim(), message: input.message.trim(),
    audience: { type: audience, ...(audience === 'route' && { route: input.route }) },
    recipients, createdBy: adminId, readBy: [adminId],
  });
  // Phones: everyone with the app, or customers with an upcoming trip on the route. Not awaited.
  const users = audience === 'route'
    ? Booking.distinct('user', { route: input.route, status: 'confirmed', travelDate: { $gte: todayIST() } })
    : PushToken.distinct('user');
  users.then((ids) => push.sendToUsers(ids.filter(Boolean), {
    title: n.title, body: n.message, data: { notificationId: n._id, type: n.type, tab: tabOf(n.type) },
  })).catch((e) => console.error('[push] broadcast failed:', e.message));
  const full = await Notification.findById(n._id).populate('createdBy', 'firstName lastName').populate('audience.route', 'code fromCity toCity').lean();
  return shape(full, adminId);
}

/** Topbar search: a few hits from each kind of record. */
async function globalSearch(q) {
  const term = typeof q === 'string' ? q.trim().slice(0, 60) : '';
  if (term.length < 2) return { query: term, results: [] };
  const re = new RegExp(escapeRegex(term), 'i');
  const digits = term.replace(/\D/g, '');
  const regTerm = term.replace(/[\s-]+/g, ''); // bus numbers are stored without spaces
  const phoneOr = digits.length >= 4 ? [{ 'contact.phone': new RegExp(escapeRegex(digits)) }] : [];
  const [bookings, users, buses, routes, operators, coupons] = await Promise.all([
    Booking.find({ $or: [{ bookingNo: re }, { pnr: re }, { 'contact.name': re }, ...phoneOr] })
      .sort({ createdAt: -1 }).limit(5).select('bookingNo pnr contact.name trip.fromCity trip.toCity travelDate status').lean(),
    User.find({ $or: [{ firstName: re }, { lastName: re }, { email: re }, ...(digits.length >= 4 ? [{ phone: new RegExp(escapeRegex(digits)) }] : [])] })
      .limit(5).select('firstName lastName email phone role').lean(),
    Bus.find({ $or: [{ name: re }, { regNo: re }, ...(regTerm.length >= 2 ? [{ regNo: new RegExp(escapeRegex(regTerm), 'i') }] : [])] }).limit(5).select('name regNo type status').lean(),
    Route.find({ $or: [{ code: re }, { fromCity: re }, { toCity: re }] }).limit(5).select('code fromCity toCity status').lean(),
    Operator.find({ name: re }).limit(5).select('name status').lean(),
    Coupon.find({ $or: [{ code: re }, { name: re }] }).limit(5).select('code name status').lean(),
  ]);
  const name = (u) => [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || u.phone;
  const results = [
    ...bookings.map((b) => ({ type: 'Booking', id: b._id, label: `${b.bookingNo} • ${b.contact?.name}`, sub: `PNR ${b.pnr} • ${b.trip?.fromCity} → ${b.trip?.toCity} • ${b.travelDate}${b.status === 'cancelled' ? ' • cancelled' : ''}`, path: `/admin/bookings?id=${b._id}` })),
    ...users.map((u) => ({ type: u.role === 'admin' ? 'Admin' : 'Customer', id: u._id, label: name(u), sub: [u.email, u.phone].filter(Boolean).join(' • '), path: `/admin/users?search=${encodeURIComponent(u.email || u.phone || name(u))}` })),
    ...buses.map((b) => ({ type: 'Bus', id: b._id, label: `${b.name} (${b.regNo})`, sub: `${b.type} • ${b.status}`, path: `/admin/buses?search=${encodeURIComponent(b.regNo)}` })),
    ...routes.map((r) => ({ type: 'Route', id: r._id, label: `${r.fromCity} → ${r.toCity}`, sub: `${r.code} • ${r.status}`, path: `/admin/routes?search=${encodeURIComponent(r.code)}` })),
    ...operators.map((o) => ({ type: 'Operator', id: o._id, label: o.name, sub: o.status, path: `/admin/operators?search=${encodeURIComponent(o.name)}` })),
    ...coupons.map((c) => ({ type: 'Coupon', id: c._id, label: c.code, sub: `${c.name} • ${c.status}`, path: `/admin/coupons?search=${encodeURIComponent(c.code)}` })),
  ];
  return { query: term, results };
}

module.exports = {
  alert, bookingAlerts, couponLimitCheck, list, markRead, remove, broadcast, audienceCount, globalSearch,
  notifyCustomer, customerAlerts, customerList, customerMarkRead, customerUnreadCount,
};
