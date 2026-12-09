const crypto = require('crypto');
const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const { pagination, pageResult, searchFilter, enumFilter } = require('../utils/query');
const { alert, notifyCustomer } = require('./notification.service');

/* Help & Support: "Send Feedback" and "Raise Request" (tickets with replies). */

const OPEN_LIMIT = 5; // open tickets one customer can have at a time

function newTicketNo() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return `SR-${Array.from(crypto.randomBytes(6), (b) => alphabet[b % alphabet.length]).join('')}`;
}

async function ownBooking(user, bookingId) {
  if (!bookingId) return undefined;
  const b = await Booking.findOne({ _id: bookingId, user: user._id }).select('_id').lean();
  if (!b) throw ApiError.badRequest('That booking is not one of yours.');
  return b._id;
}

const shape = (f, { forAdmin = false } = {}) => ({
  _id: f._id, kind: f.kind, ticketNo: f.ticketNo || null, category: f.category, subject: f.subject, message: f.message,
  appRating: f.appRating ?? null, status: f.status,
  booking: f.booking && typeof f.booking === 'object' && f.booking.bookingNo
    ? { _id: f.booking._id, bookingNo: f.booking.bookingNo, pnr: f.booking.pnr } : (f.booking || null),
  replies: (f.replies || []).map((r) => ({
    fromSupport: r.fromSupport, message: r.message, at: r.at,
    ...(forAdmin && r.by && typeof r.by === 'object' && { by: { _id: r.by._id, name: [r.by.firstName, r.by.lastName].filter(Boolean).join(' ') } }),
  })),
  ...(forAdmin && f.user && typeof f.user === 'object' && {
    customer: { _id: f.user._id, name: [f.user.firstName, f.user.lastName].filter(Boolean).join(' '), email: f.user.email || null, phone: f.user.phone || f.user.contactPhone || null },
  }),
  lastReplyAt: f.lastReplyAt || null, resolvedAt: f.resolvedAt || null, createdAt: f.createdAt, updatedAt: f.updatedAt,
});

/* ------------------------------ Customer ------------------------------ */

/** POST /customer/feedback { message, appRating?, category? } */
async function sendFeedback(user, input) {
  const f = await Feedback.create({
    kind: 'feedback', user: user._id, message: input.message.trim(), appRating: input.appRating, category: input.category || 'app',
  });
  return shape(f.toObject());
}

/** POST /customer/support-requests { category, subject, message, bookingId? } */
async function createRequest(user, input) {
  const open = await Feedback.countDocuments({ user: user._id, kind: 'request', status: { $in: ['open', 'in_progress'] } });
  if (open >= OPEN_LIMIT) throw ApiError.badRequest(`You already have ${open} open requests. Our team will reply to those first.`);
  const booking = await ownBooking(user, input.bookingId);
  let f;
  for (let i = 0; i < 3 && !f; i++) {
    try {
      f = await Feedback.create({
        kind: 'request', ticketNo: newTicketNo(), user: user._id, category: input.category,
        subject: input.subject.trim(), message: input.message.trim(), booking,
      });
    } catch (e) { if (e.code !== 11000) throw e; }
  }
  if (!f) throw new ApiError(500, 'Could not create the request. Please try again.');
  const who = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email || 'A customer';
  await alert({
    type: 'support_request', link: `/admin/support?id=${f._id}`,
    title: `Support request ${f.ticketNo}`, message: `${who} • ${f.category} • ${f.subject}`,
  });
  return shape(f.toObject());
}

/** GET /customer/support-requests?status=open|in_progress|resolved|closed */
async function myRequests(user, q) {
  const page = pagination(q);
  const status = enumFilter(q.status, Feedback.STATUSES, 'status');
  const filter = { user: user._id, kind: 'request', ...(status && { status }) };
  const [items, total] = await Promise.all([
    Feedback.find(filter).sort({ updatedAt: -1 }).skip(page.skip).limit(page.limit).populate('booking', 'bookingNo pnr').lean(),
    Feedback.countDocuments(filter),
  ]);
  return pageResult(items.map((f) => shape(f)), total, page);
}

async function ownRequest(user, id) {
  const f = mongoose.isValidObjectId(id) ? await Feedback.findOne({ _id: id, user: user._id, kind: 'request' }) : null;
  if (!f) throw ApiError.notFound('Support request not found.');
  return f;
}

async function myRequest(user, id) {
  const f = await ownRequest(user, id);
  await f.populate('booking', 'bookingNo pnr');
  return shape(f.toObject());
}

/** Customer writes back. A resolved request opens again; a closed one stays closed. */
async function customerReply(user, id, { message }) {
  const f = await ownRequest(user, id);
  if (f.status === 'closed') throw ApiError.badRequest('This request is closed. Please raise a new one.');
  f.replies.push({ by: user._id, fromSupport: false, message: message.trim() });
  f.lastReplyAt = new Date();
  if (f.status === 'resolved') { f.status = 'open'; f.resolvedAt = undefined; }
  await f.save();
  await alert({ type: 'support_request', link: `/admin/support?id=${f._id}`, title: `Customer replied on ${f.ticketNo}`, message: message.trim().slice(0, 200) });
  return myRequest(user, id);
}

/* -------------------------------- Admin -------------------------------- */

const adminPopulate = [
  { path: 'user', select: 'firstName lastName email phone contactPhone' },
  { path: 'booking', select: 'bookingNo pnr' },
  { path: 'replies.by', select: 'firstName lastName' },
];

// The customer app's Live Chat is a request with this subject (app: LiveChatScreen.subject).
const LIVE_CHAT = 'Live chat';

/** GET /admin/support?kind=request|feedback&channel=chat|request&status=&category=&search= */
async function adminList(q) {
  const page = pagination(q);
  const kind = enumFilter(q.kind, ['request', 'feedback'], 'kind') || 'request';
  const status = enumFilter(q.status, Feedback.STATUSES, 'status');
  const category = enumFilter(q.category, Feedback.CATEGORIES, 'category');
  const channel = enumFilter(q.channel, ['chat', 'request'], 'channel');
  const filter = {
    kind, ...(status && { status }), ...(category && { category }),
    ...(channel && { subject: channel === 'chat' ? LIVE_CHAT : { $ne: LIVE_CHAT } }),
    ...searchFilter(q.search, ['ticketNo', 'subject', 'message']),
  };
  // Live chats waiting on the team come first, newest message on top.
  const sort = channel === 'chat' ? { lastReplyAt: -1, createdAt: -1 } : { createdAt: -1 };
  const [items, total, counts, liveChats] = await Promise.all([
    Feedback.find(filter).sort(sort).skip(page.skip).limit(page.limit).populate(adminPopulate).lean(),
    Feedback.countDocuments(filter),
    Feedback.aggregate([{ $match: { kind: 'request' } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Feedback.countDocuments({ kind: 'request', subject: LIVE_CHAT, status: { $in: ['open', 'in_progress'] } }),
  ]);
  const by = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  return {
    ...pageResult(items.map((f) => ({ ...shape(f, { forAdmin: true }), liveChat: f.subject === LIVE_CHAT })), total, page),
    summary: { open: by.open || 0, in_progress: by.in_progress || 0, resolved: by.resolved || 0, closed: by.closed || 0, liveChats },
  };
}

async function adminGet(id) {
  const f = mongoose.isValidObjectId(id) ? await Feedback.findById(id).populate(adminPopulate).lean() : null;
  if (!f) throw ApiError.notFound('Support request not found.');
  return { ...shape(f, { forAdmin: true }), liveChat: f.subject === LIVE_CHAT };
}

/** POST /admin/support/:id/reply { message, status? } — the customer gets a notification. */
async function adminReply(id, { message, status }, admin) {
  const f = mongoose.isValidObjectId(id) ? await Feedback.findOne({ _id: id, kind: 'request' }) : null;
  if (!f) throw ApiError.notFound('Support request not found.');
  f.replies.push({ by: admin._id, fromSupport: true, message: message.trim() });
  f.lastReplyAt = new Date();
  setStatus(f, status || (f.status === 'open' ? 'in_progress' : f.status));
  await f.save();
  await notifyCustomer(f.user, {
    type: 'support_update', title: `Reply on your request ${f.ticketNo}`,
    message: `${message.trim().slice(0, 300)}${f.status === 'resolved' ? ' (marked resolved)' : ''}`,
  });
  return adminGet(id);
}

function setStatus(f, status) {
  f.status = status;
  f.resolvedAt = status === 'resolved' || status === 'closed' ? (f.resolvedAt || new Date()) : undefined;
}

/** PATCH /admin/support/:id { status } */
async function adminSetStatus(id, { status }) {
  const f = mongoose.isValidObjectId(id) ? await Feedback.findOne({ _id: id, kind: 'request' }) : null;
  if (!f) throw ApiError.notFound('Support request not found.');
  const was = f.status;
  setStatus(f, status);
  await f.save();
  if (was !== status && (status === 'resolved' || status === 'closed')) {
    await notifyCustomer(f.user, { type: 'support_update', title: `Request ${f.ticketNo} ${status}`, message: `Your request "${f.subject}" is ${status}. Reply in the app if you still need help.` });
  }
  return adminGet(id);
}

module.exports = { sendFeedback, createRequest, myRequests, myRequest, customerReply, adminList, adminGet, adminReply, adminSetStatus };
