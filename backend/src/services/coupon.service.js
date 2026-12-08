const Coupon = require('../models/Coupon');
const Booking = require('../models/Booking');
const Route = require('../models/Route');
const ApiError = require('../utils/ApiError');
const { makeCrud } = require('./crud.service');
const { enumFilter } = require('../utils/query');
const { todayIST, istToDate, addDays } = require('../utils/time');
const { COUPON_CATEGORIES } = require('../utils/constants');

const money = (n) => Math.round(n * 100) / 100;
const phoneTail = (p) => String(p || '').replace(/\D/g, '').slice(-10);

/** Rupees off a seat total. Whole rupees, never more than the seat total. */
function discountFor(rule, seatTotal) {
  if (!rule || !rule.discountType || seatTotal <= 0) return 0;
  let d = rule.discountType === 'percent' ? (seatTotal * rule.discountValue) / 100 : rule.discountValue;
  if (rule.discountType === 'percent' && rule.maxDiscount > 0) d = Math.min(d, rule.maxDiscount);
  return Math.floor(Math.min(d, seatTotal));
}

function couponState(c, today = todayIST()) {
  if (c.status !== 'active') return 'inactive';
  if (c.validTo && c.validTo < today) return 'expired';
  if (c.validFrom && c.validFrom > today) return 'upcoming';
  if (c.usageLimit > 0 && c.usedCount >= c.usageLimit) return 'exhausted';
  return 'live';
}

const ruleOf = (c) => ({ discountType: c.discountType, discountValue: c.discountValue, maxDiscount: c.maxDiscount || 0 });

/** Bookings by this phone that still count (not cancelled). */
function phoneFilter(phone) {
  const tail = phoneTail(phone);
  return tail.length === 10 ? { 'contact.phone': { $regex: `${tail}$` } } : { 'contact.phone': String(phone || '').trim() };
}

/**
 * Check a code for a booking and work out the discount. Throws a clear 400 when the coupon cannot be used.
 * ctx: { routeId, seatTotal, phone, paymentMethod }
 */
async function checkCoupon(rawCode, ctx) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) throw ApiError.badRequest('Enter a coupon code.');
  const coupon = await Coupon.findOne({ code }).lean();
  if (!coupon) throw ApiError.badRequest(`Coupon ${code} does not exist.`);
  const state = couponState(coupon);
  if (state === 'inactive') throw ApiError.badRequest(`Coupon ${code} is not active.`);
  if (state === 'expired') throw ApiError.badRequest(`Coupon ${code} expired on ${coupon.validTo}.`);
  if (state === 'upcoming') throw ApiError.badRequest(`Coupon ${code} can be used from ${coupon.validFrom}.`);
  if (state === 'exhausted') throw ApiError.badRequest(`Coupon ${code} has reached its usage limit.`);
  if (coupon.routes.length && !coupon.routes.some((r) => String(r) === String(ctx.routeId))) throw ApiError.badRequest(`Coupon ${code} is not valid on this route.`);
  if (coupon.paymentMethods.length && ctx.paymentMethod && !coupon.paymentMethods.includes(ctx.paymentMethod)) {
    throw ApiError.badRequest(`Coupon ${code} is only for ${coupon.paymentMethods.join(' / ').toUpperCase()} payments.`);
  }
  if (coupon.minBookingAmount > 0 && ctx.seatTotal < coupon.minBookingAmount) {
    throw ApiError.badRequest(`Coupon ${code} needs a booking of at least ₹${coupon.minBookingAmount} (seat total is ₹${ctx.seatTotal}).`);
  }
  if ((coupon.perUserLimit > 0 || coupon.newUsersOnly) && !ctx.phone) throw ApiError.badRequest(`Enter the customer's phone to use coupon ${code}.`);
  if (coupon.newUsersOnly && (await Booking.exists({ ...phoneFilter(ctx.phone), status: 'confirmed' }))) {
    throw ApiError.badRequest(`Coupon ${code} is only for first-time customers.`);
  }
  if (coupon.perUserLimit > 0) {
    const used = await Booking.countDocuments({ ...phoneFilter(ctx.phone), 'fare.coupon': coupon._id, status: 'confirmed' });
    if (used >= coupon.perUserLimit) throw ApiError.badRequest(`This customer has already used coupon ${code}${coupon.perUserLimit > 1 ? ` ${used} times` : ''}.`);
  }
  const discount = discountFor(coupon, ctx.seatTotal);
  if (discount <= 0) throw ApiError.badRequest(`Coupon ${code} gives no discount on this booking.`);
  return { coupon, discount, rule: ruleOf(coupon) };
}

/** Take one use of the coupon inside the booking transaction; fails if the limit was hit meanwhile. */
async function reserveUse(couponId, session) {
  const r = await Coupon.updateOne(
    { _id: couponId, status: 'active', $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
    { $inc: { usedCount: 1 } },
    { session }
  );
  if (!r.modifiedCount) throw ApiError.conflict('This coupon just reached its usage limit or was switched off. Remove it and try again.');
}

/** Give a use back (booking cancelled). */
async function releaseUse(couponId, session) {
  if (!couponId) return;
  await Coupon.updateOne({ _id: couponId, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }, { session });
}

/** Per-coupon numbers from live bookings. */
async function statsFor(ids, match = {}) {
  if (!ids.length) return new Map();
  const rows = await Booking.aggregate([
    { $match: { 'fare.coupon': { $in: ids }, status: 'confirmed', ...match } },
    { $group: { _id: '$fare.coupon', uses: { $sum: 1 }, discount: { $sum: '$fare.discount' }, revenue: { $sum: '$fare.total' }, users: { $addToSet: '$contact.phone' } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), { uses: r.uses, discountGiven: money(r.discount), revenue: money(r.revenue), uniqueUsers: r.users.length }]));
}
const EMPTY_STATS = { uses: 0, discountGiven: 0, revenue: 0, uniqueUsers: 0 };

const coupons = makeCrud({
  Model: Coupon,
  label: 'Coupon',
  searchFields: ['code', 'name', 'description'],
  populate: [{ path: 'routes', select: 'code fromCity toCity' }],
  sort: { status: 1, createdAt: -1 },
  duplicateMessage: 'A coupon with this code already exists.',
  filters: (q) => {
    const f = {};
    const status = enumFilter(q.status, ['active', 'inactive'], 'Status');
    const category = enumFilter(q.category, COUPON_CATEGORIES, 'Category');
    if (status) f.status = status;
    if (category) f.category = category;
    return f;
  },
  decorate: async (items) => {
    const today = todayIST();
    const stats = await statsFor(items.map((c) => c._id));
    return items.map((c) => ({ ...c, state: couponState(c, today), stats: stats.get(String(c._id)) || EMPTY_STATS }));
  },
  async summary() {
    const today = todayIST();
    const [all, totals] = await Promise.all([
      Coupon.find().select('status validFrom validTo usageLimit usedCount').lean(),
      Booking.aggregate([
        { $match: { 'fare.coupon': { $type: 'objectId' }, status: 'confirmed' } },
        { $group: { _id: null, uses: { $sum: 1 }, discount: { $sum: '$fare.discount' } } },
      ]),
    ]);
    const states = all.map((c) => couponState(c, today));
    return {
      total: all.length,
      live: states.filter((s) => s === 'live').length,
      redemptions: totals[0]?.uses || 0,
      discountGiven: money(totals[0]?.discount || 0),
    };
  },
  async beforeWrite(c, { isNew }) {
    if (c.validFrom && c.validTo && c.validFrom > c.validTo) throw ApiError.badRequest('"Valid from" must be on or before "Valid to".');
    if (c.discountType === 'percent' && c.discountValue > 100) throw ApiError.badRequest('Percent discount cannot be more than 100%.');
    if (c.discountType === 'flat' && c.discountValue > 10000) throw ApiError.badRequest('Flat discount cannot be more than ₹10,000.');
    if (c.discountType === 'flat') c.maxDiscount = 0;
    if (c.isModified('routes') && c.routes.length) {
      c.routes = [...new Set(c.routes.map(String))];
      const n = await Route.countDocuments({ _id: { $in: c.routes } });
      if (n !== c.routes.length) throw ApiError.badRequest('One or more selected routes do not exist.');
    }
    if (c.paymentMethods) c.paymentMethods = [...new Set(c.paymentMethods)];
    if (!isNew && c.isModified('code') && (await Booking.exists({ 'fare.coupon': c._id }))) {
      throw ApiError.badRequest('This coupon has been used on bookings, so its code cannot be changed. Create a new coupon instead.');
    }
  },
  async beforeDelete(c) {
    if (await Booking.exists({ 'fare.coupon': c._id })) {
      throw ApiError.badRequest('This coupon has been used on bookings and cannot be deleted. Set it to inactive instead.');
    }
  },
});

/** Usage report over a booking-date range (IST, default last 30 days). */
async function report(q = {}) {
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  if ((q.from && !dateRe.test(q.from)) || (q.to && !dateRe.test(q.to))) throw ApiError.badRequest('Dates must be YYYY-MM-DD.');
  const to = q.to || todayIST();
  const from = q.from || addDays(to, -29);
  if (from > to) throw ApiError.badRequest('"From" date must be on or before the "To" date.');
  const created = { $gte: istToDate(from), $lt: istToDate(addDays(to, 1)) };
  const live = { status: 'confirmed', createdAt: created };
  const withCoupon = { ...live, 'fare.coupon': { $type: 'objectId' } };
  const ist = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } };

  const [totals, allBookings, daily, byCoupon] = await Promise.all([
    Booking.aggregate([
      { $match: withCoupon },
      { $group: { _id: null, uses: { $sum: 1 }, discount: { $sum: '$fare.discount' }, revenue: { $sum: '$fare.total' }, users: { $addToSet: '$contact.phone' } } },
    ]),
    Booking.countDocuments(live),
    Booking.aggregate([
      { $match: withCoupon },
      { $group: { _id: ist, uses: { $sum: 1 }, discount: { $sum: '$fare.discount' } } },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: withCoupon },
      { $group: { _id: '$fare.coupon', code: { $last: '$fare.couponCode' }, uses: { $sum: 1 }, discount: { $sum: '$fare.discount' }, revenue: { $sum: '$fare.total' }, users: { $addToSet: '$contact.phone' } } },
      { $sort: { uses: -1 } },
    ]),
  ]);

  const docs = await Coupon.find({ _id: { $in: byCoupon.map((r) => r._id) } }).lean();
  const docMap = new Map(docs.map((c) => [String(c._id), c]));
  const rows = byCoupon.map((r) => {
    const c = docMap.get(String(r._id));
    return {
      _id: r._id, code: c?.code || r.code, name: c?.name || '(deleted)', category: c?.category || 'general',
      discountType: c?.discountType, discountValue: c?.discountValue, maxDiscount: c?.maxDiscount, state: c ? couponState(c) : 'inactive',
      uses: r.uses, uniqueUsers: r.users.length, discountGiven: money(r.discount), revenue: money(r.revenue),
      share: allBookings ? Math.round((r.uses / allBookings) * 1000) / 10 : 0,
    };
  });

  const byCategory = {};
  for (const r of rows) {
    byCategory[r.category] = byCategory[r.category] || { category: r.category, uses: 0, discountGiven: 0 };
    byCategory[r.category].uses += r.uses;
    byCategory[r.category].discountGiven = money(byCategory[r.category].discountGiven + r.discountGiven);
  }

  // Fill missing days so the trend line has every date in the range.
  const dayMap = new Map(daily.map((d) => [d._id, d]));
  const trend = [];
  for (let d = from, i = 0; d <= to && i < 366; d = addDays(d, 1), i++) trend.push({ date: d, uses: dayMap.get(d)?.uses || 0, discount: money(dayMap.get(d)?.discount || 0) });

  const t = totals[0] || { uses: 0, discount: 0, revenue: 0, users: [] };
  return {
    from, to,
    totals: {
      uses: t.uses, uniqueUsers: t.users.length, discountGiven: money(t.discount), revenue: money(t.revenue),
      bookings: allBookings, share: allBookings ? Math.round((t.uses / allBookings) * 1000) / 10 : 0,
      avgDiscount: t.uses ? money(t.discount / t.uses) : 0,
    },
    trend,
    byCategory: Object.values(byCategory).sort((a, b) => b.uses - a.uses),
    coupons: rows,
  };
}

/** A short line the app shows under the coupon title, e.g. "10% off, up to ₹300" / "₹100 off". */
function offerText(c) {
  const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
  const main = c.discountType === 'percent'
    ? `${c.discountValue}% off${c.maxDiscount ? `, up to ${inr(c.maxDiscount)}` : ''}`
    : `${inr(c.discountValue)} off`;
  return `${main}${c.minBookingAmount ? ` on bookings above ${inr(c.minBookingAmount)}` : ''}`;
}

/** Live coupons for the customer app / website Offers screen (no login needed). */
async function publicOffers() {
  const today = todayIST();
  const docs = await Coupon.find({
    status: 'active',
    $and: [
      { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: today } }] },
      { $or: [{ validTo: { $exists: false } }, { validTo: null }, { validTo: { $gte: today } }] },
    ],
  }).populate('routes', 'fromCity toCity').sort({ discountValue: -1, createdAt: -1 }).lean();
  return docs
    .filter((c) => couponState(c, today) === 'live')
    .map((c) => ({
      code: c.code, title: c.name, description: c.description || '', category: c.category,
      discountType: c.discountType, discountValue: c.discountValue, maxDiscount: c.maxDiscount || 0,
      minBookingAmount: c.minBookingAmount || 0, validTo: c.validTo || null, newUsersOnly: Boolean(c.newUsersOnly),
      perUserLimit: c.perUserLimit || 0, paymentMethods: c.paymentMethods || [],
      routes: (c.routes || []).map((r) => ({ fromCity: r.fromCity, toCity: r.toCity })),
      offerText: offerText(c),
    }));
}

module.exports = { publicOffers, coupons, checkCoupon, reserveUse, releaseUse, discountFor, couponState, report };
