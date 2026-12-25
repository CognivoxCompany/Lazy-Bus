const crypto = require('crypto');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Schedule = require('../models/Schedule');
const Seat = require('../models/Seat');
const Payment = require('../models/Payment');
const Route = require('../models/Route');
const ApiError = require('../utils/ApiError');
const { pagination, searchFilter, enumFilter, pageResult, escapeRegex } = require('../utils/query');
const { todayIST, istToDate, weekdayOf, addDays } = require('../utils/time');
const { BOOKING_STATUS, PAYMENT_STATUS, PAYMENT_METHODS } = require('../utils/constants');
const { getSettingsDoc } = require('./settings.service');
const { priceSegment, fareOfSeat, priceSchedule, rulesForDate } = require('./pricing.service');
const { findByPlaces, findByStops, describe } = require('../utils/segment');
const { checkCoupon, reserveUse, releaseUse, discountFor } = require('./coupon.service');
const { bookingAlerts, customerAlerts, couponLimitCheck } = require('./notification.service');
const { activeHolds, assertNotHeld } = require('./seatLock.service');
const inv = require('./seatInventory.service');
const policy = require('../utils/refundPolicy');
const { hasLeft, leftFilter, aheadFilter, LEAVES_AT } = require('../utils/departure');
const payments = require('./payment.service');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const code = (len) => Array.from(crypto.randomBytes(len), (b) => ALPHABET[b % ALPHABET.length]).join('');
const money = (n) => Math.round(n * 100) / 100;

/** When the bus leaves the chosen boarding stop (no / unknown stop = the first one). */
function boardTime(route, departureAt, stops = {}) {
  let min = 0;
  try { min = describe(route, findByStops(route, stops.boarding, stops.dropping)).fromMinutes; } catch { /* the caller reports a bad stop name */ }
  return new Date(departureAt.getTime() + min * 60000);
}

/** A trip that can still be booked from the customer's stop, even if the bus has already left its first stop. */
async function loadTrip(scheduleId, travelDate, stops = {}) {
  if (!mongoose.isValidObjectId(scheduleId)) throw ApiError.badRequest('Schedule is invalid.');
  const schedule = await Schedule.findById(scheduleId).populate('route').populate('bus').populate('operator');
  if (!schedule) throw ApiError.badRequest('Selected schedule does not exist.');
  const { route, bus, operator } = schedule;
  if (schedule.status !== 'active') throw ApiError.badRequest('This schedule is inactive.');
  if (!route || route.status !== 'active') throw ApiError.badRequest('This route is inactive.');
  if (!bus || bus.status !== 'active') throw ApiError.badRequest('This bus is not active (inactive or under maintenance).');
  if (!operator || operator.status !== 'active') throw ApiError.badRequest('This operator is not active.');

  if (schedule.validFrom && travelDate < schedule.validFrom) throw ApiError.badRequest(`This schedule runs from ${schedule.validFrom}.`);
  if (schedule.validTo && travelDate > schedule.validTo) throw ApiError.badRequest(`This schedule ended on ${schedule.validTo}.`);
  if (!schedule.days.includes(weekdayOf(travelDate))) throw ApiError.badRequest('This bus does not run on the selected date.');
  if ((schedule.offDates || []).includes(travelDate)) throw ApiError.badRequest('This bus does not run on the selected date (cancelled / holiday).');

  const departureAt = istToDate(travelDate, schedule.departureTime);
  const boardAt = boardTime(route, departureAt, stops);
  if (boardAt <= new Date()) throw ApiError.badRequest(departureAt < boardAt ? 'The bus has already left this boarding point.' : 'This trip has already departed.');
  return { schedule, route, bus, operator, departureAt, boardAt };
}

/** Seat map for one trip: every seat label and which are already taken. */
async function seatMap(scheduleId, travelDate, stops = {}) {
  if (!mongoose.isValidObjectId(scheduleId)) throw ApiError.notFound('Schedule not found.');
  const schedule = await Schedule.findById(scheduleId).populate('bus', 'seatNumbers totalSeats name regNo type').populate('route');
  if (!schedule) throw ApiError.notFound('Schedule not found.');
  // Busy on the chosen part of the route (whole route when no stops are given).
  const seg = stops.boarding || stops.dropping ? findByStops(schedule.route, stops.boarding, stops.dropping) : inv.wholeSeg(schedule.route);
  const taken = await inv.takenSeats(schedule._id, travelDate, seg);
  const booked = taken.seats;
  const held = (await activeHolds(schedule._id, travelDate, seg)).map((h) => h.seatNo).filter((s) => !booked.includes(s));
  return {
    seatNumbers: schedule.bus.seatNumbers,
    booked,
    blocked: taken.blocked, // held back by the admin (quota), shown separately
    held, // picked by a customer who is paying right now
    available: schedule.bus.seatNumbers.length - booked.length - held.length,
    baseFare: schedule.baseFare,
  };
}

function pickStop(route, name, kind, fallback) {
  if (!route.stops.length) {
    if (name && name.trim().toLowerCase() !== fallback.toLowerCase()) throw ApiError.badRequest(`This route has no stops; ${kind} point must be ${fallback}.`);
    return fallback;
  }
  const allowed = route.stops.filter((s) => s.type === 'both' || s.type === kind);
  if (!name) return allowed[kind === 'boarding' ? 0 : allowed.length - 1]?.name || fallback;
  const hit = allowed.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  if (!hit) throw ApiError.badRequest(`"${name}" is not a ${kind} point on this route.`);
  return hit.name;
}

/** Sum of the seat fares: `seats` is a list of seat labels (berths may cost more) or just a count. */
const seatTotalOf = (price, seats) => money(Array.isArray(seats)
  ? seats.reduce((sum, no) => sum + fareOfSeat(price, no), 0)
  : price.seatFare * seats);

/**
 * price = result of priceSchedule / priceSegment (seatFare, sleeperFare after rules + surge).
 * seats = seat labels (or a count, priced at the seat fare).
 * coupon (optional) = { coupon, discount, rule } from checkCoupon, or { code, id, rule } to re-apply on a new fare.
 * The discount comes off the seat total; GST is charged on what is left.
 */
function computeFare(price, seats, settings, convenienceFee = settings.convenienceFee, coupon = null) {
  const seatTotal = seatTotalOf(price, seats);
  const discount = coupon ? (coupon.discount ?? discountFor(coupon.rule, seatTotal)) : 0;
  const taxable = money(seatTotal - discount);
  const fee = money(convenienceFee);
  const gst = money((taxable * settings.gstRate) / 100);
  return {
    seatFare: price.seatFare, baseFare: price.baseFare, fareRule: price.rule?.name || '', surgePercent: price.surgePercent,
    ...(price.sleeperFare ? { sleeperFare: price.sleeperFare } : {}),
    seatTotal, discount,
    couponCode: coupon ? (coupon.coupon?.code || coupon.code) : '',
    coupon: coupon ? (coupon.coupon?._id || coupon.id || null) : null,
    couponRule: coupon ? coupon.rule : undefined,
    convenienceFee: fee, gstRate: settings.gstRate, gst, total: money(taxable + fee + gst),
  };
}

/** Fare for a trip + seat count, with an optional coupon checked the same way createBooking does. */
async function quoteBooking(input) {
  const settings = await getSettingsDoc();
  const { schedule, route, bus, operator } = await loadTrip(input.scheduleId, input.travelDate, { boarding: input.boardingPoint, dropping: input.droppingPoint });
  const seatCount = input.seatCount;
  if (seatCount > settings.maxSeatsPerBooking) throw ApiError.badRequest(`Maximum ${settings.maxSeatsPerBooking} seats per booking.`);
  const price = await priceSchedule(schedule, route, bus, operator, input.travelDate, settings, { boarding: input.boardingPoint, dropping: input.droppingPoint });
  const seats = input.seats?.length ? input.seats : seatCount;
  const plain = computeFare(price, seats, settings);
  let coupon = null;
  if (input.couponCode) {
    coupon = await checkCoupon(input.couponCode, { routeId: route._id, seatTotal: plain.seatTotal, phone: input.phone, paymentMethod: input.paymentMethod });
  }
  const fare = coupon ? computeFare(price, seats, settings, undefined, coupon) : plain;
  const { coupon: _id, couponRule, ...shown } = fare;
  return {
    fare: shown,
    coupon: coupon && { code: coupon.coupon.code, name: coupon.coupon.name, discount: coupon.discount, description: coupon.coupon.description },
  };
}

const tripSnapshot = (schedule, route, bus, operator) => ({
  fromCity: route.fromCity, toCity: route.toCity, operatorName: operator.name, busName: bus.name,
  busRegNo: bus.regNo, busType: bus.type, departureTime: schedule.departureTime, durationMinutes: route.durationMinutes,
});

const clock = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/**
 * Trips (schedule + date) bookable on a date, optionally between two places.
 * A place matches a route's end city or any stop on it (name or city), so a customer can board or get off midway:
 * times and fares are then for that part of the route.
 * q.route + q.boarding / q.dropping: one route, for the chosen stops (empty = whole route).
 * Only active schedule/route/bus/operator, running that weekday, within validity, not yet gone from the customer's stop.
 */
async function searchTrips(q) {
  const date = q.date;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw ApiError.badRequest('date must be YYYY-MM-DD.');
  if (date < todayIST()) throw ApiError.badRequest('Travel date cannot be in the past.');
  const routeFilter = { status: 'active' };
  if (q.route) {
    if (!mongoose.isValidObjectId(q.route)) throw ApiError.badRequest('Route is invalid.');
    routeFilter._id = q.route;
  }
  const place = (v) => {
    const re = new RegExp(`^${escapeRegex(String(v).trim().slice(0, 80))}$`, 'i');
    return { $or: [{ fromCity: re }, { toCity: re }, { 'stops.name': re }, { 'stops.city': re }] };
  };
  if (q.from || q.to) routeFilter.$and = [q.from && place(q.from), q.to && place(q.to)].filter(Boolean);
  // Which part of each route the customer rides.
  const segOf = new Map();
  (await Route.find(routeFilter).lean()).forEach((r) => {
    let at = null;
    if (q.from && q.to) at = findByPlaces(r, q.from, q.to);
    else if (q.route) at = findByStops(r, q.boarding, q.dropping); // bad stop names are the caller's error
    else { try { at = findByStops(r); } catch { at = null; } }
    if (at) segOf.set(String(r._id), describe(r, at));
  });
  const routeIds = [...segOf.keys()];

  const settings = await getSettingsDoc();
  const schedules = await Schedule.find({ route: { $in: routeIds }, status: 'active', days: weekdayOf(date) })
    .populate('route').populate('bus').populate('operator').lean();
  const now = new Date();
  // The bus may have started already: it can be booked until it leaves the customer's own boarding stop.
  const segFor = new Map();
  const onTime = (s) => {
    const gone = (now - istToDate(date, s.departureTime)) / 60000;
    let seg = segOf.get(String(s.route._id));
    if (seg.fromMinutes <= gone && q.from && q.to) {
      const at = findByPlaces(s.route, q.from, q.to, gone); // a later stop in the same city
      if (at) seg = describe(s.route, at);
    }
    segFor.set(String(s._id), seg);
    return seg.fromMinutes > gone;
  };
  const trips = schedules.filter((s) =>
    s.bus?.status === 'active' && s.operator?.status === 'active' &&
    (!s.validFrom || date >= s.validFrom) && (!s.validTo || date <= s.validTo) &&
    !(s.offDates || []).includes(date) &&
    onTime(s));

  // Seats busy on each trip's searched part of the route (a seat free from Purnia onwards still counts as free).
  const takenBy = await inv.busyCounts(date, new Map(trips.map((t) => [t._id, segFor.get(String(t._id))])));
  const heldBy = new Map();
  for (const t of trips) {
    const n = (await activeHolds(t._id, date, segFor.get(String(t._id)))).length;
    if (n) heldBy.set(String(t._id), n);
  }
  const rules = await rulesForDate(date);
  const items = trips
    .map((s) => {
      const seg = segFor.get(String(s._id));
      const start = Number(s.departureTime.slice(0, 2)) * 60 + Number(s.departureTime.slice(3));
      const dep = start + seg.fromMinutes;
      const arr = start + seg.toMinutes;
      const total = s.bus.seatNumbers.length;
      const booked = takenBy.get(String(s._id)) || 0;
      const price = priceSegment({
        schedule: s, routeId: s.route._id, operatorId: s.operator._id, bus: s.bus, travelDate: date, booked, seg,
      }, rules, settings.dynamicPricing);
      return {
        scheduleId: s._id, travelDate: date,
        // Times at the customer's boarding and dropping stops (the bus leaves its first stop at s.departureTime).
        departureTime: clock(dep), departureDayOffset: Math.floor(dep / 1440),
        arrivalTime: clock(arr), arrivalDayOffset: Math.floor(arr / 1440),
        durationMinutes: seg.toMinutes - seg.fromMinutes,
        busDepartureTime: s.departureTime,
        segment: { boarding: seg.boarding, dropping: seg.dropping, whole: seg.whole },
        baseFare: price.baseFare, seatFare: price.seatFare,
        sleeperFare: price.sleeperFare, sleeperBaseFare: price.sleeperBaseFare,
        fareRule: price.rule?.name || '', surgePercent: price.surgePercent,
        route: { _id: s.route._id, code: s.route.code, fromCity: s.route.fromCity, toCity: s.route.toCity, durationMinutes: s.route.durationMinutes },
        bus: { _id: s.bus._id, name: s.bus.name, regNo: s.bus.regNo, type: s.bus.type, amenities: s.bus.amenities, imageUrl: s.bus.imageUrl || '' },
        operator: { _id: s.operator._id, name: s.operator.name },
        boardingPoints: s.route.stops.filter((x) => x.type !== 'dropping').map((x) => x.name),
        droppingPoints: s.route.stops.filter((x) => x.type !== 'boarding').map((x) => x.name),
        seats: { total, booked, held: heldBy.get(String(s._id)) || 0, available: Math.max(0, total - booked - (heldBy.get(String(s._id)) || 0)) },
      };
    })
    .sort((a, b) => a.departureTime.localeCompare(b.departureTime));
  return {
    items,
    pricing: { convenienceFee: settings.convenienceFee, gstRate: settings.gstRate, maxSeatsPerBooking: settings.maxSeatsPerBooking },
  };
}

/** Counter / admin booking: payment is collected at the counter, so the booking is confirmed + paid. */
async function createBooking(input, admin) {
  const settings = await getSettingsDoc();
  const { schedule, route, bus, operator, departureAt, boardAt } = await loadTrip(input.scheduleId, input.travelDate, { boarding: input.boardingPoint, dropping: input.droppingPoint });

  const seats = input.passengers.map((p) => p.seatNo.trim());
  if (seats.length > settings.maxSeatsPerBooking) throw ApiError.badRequest(`Maximum ${settings.maxSeatsPerBooking} seats per booking.`);
  if (new Set(seats).size !== seats.length) throw ApiError.badRequest('Each passenger needs a different seat.');
  const invalid = seats.filter((s) => !bus.seatNumbers.includes(s));
  if (invalid.length) throw ApiError.badRequest(`Seat(s) ${invalid.join(', ')} do not exist on this bus.`);

  const boardingPoint = pickStop(route, input.boardingPoint, 'boarding', route.fromCity);
  const droppingPoint = pickStop(route, input.droppingPoint, 'dropping', route.toCity);
  const seg = findByStops(route, boardingPoint, droppingPoint);
  await assertNotHeld(schedule._id, input.travelDate, seats, null, seg);
  await inv.assertLadiesRule({ schedule: schedule._id, travelDate: input.travelDate, seg, bus, passengers: input.passengers.map((p) => ({ seatNo: p.seatNo.trim(), gender: p.gender })), settings });

  const price = await priceSchedule(schedule, route, bus, operator, input.travelDate, settings, { boarding: boardingPoint, dropping: droppingPoint });
  let coupon = null;
  if (input.couponCode) {
    const seatTotal = seatTotalOf(price, seats);
    coupon = await checkCoupon(input.couponCode, { routeId: route._id, seatTotal, phone: input.contact.phone, paymentMethod: input.paymentMethod });
  }
  const fare = computeFare(price, seats, settings, undefined, coupon);

  let created;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    try {
      await mongoose.connection.transaction(async (session) => {
        const [booking] = await Booking.create([{
          bookingNo: `LB${code(8)}`,
          pnr: code(6),
          contact: { name: input.contact.name.trim(), phone: input.contact.phone.trim(), email: (input.contact.email || '').trim() },
          schedule: schedule._id, route: route._id, bus: bus._id, operator: operator._id,
          trip: tripSnapshot(schedule, route, bus, operator),
          travelDate: input.travelDate, departureAt, boardAt, boardingPoint, droppingPoint,
          passengers: input.passengers.map((p) => ({ name: p.name.trim(), age: p.age, gender: p.gender, seatNo: p.seatNo.trim() })),
          seats, fare, status: 'confirmed', paymentStatus: 'paid',
          paymentMethod: input.paymentMethod, channel: 'counter', createdBy: admin._id,
        }], { session });
        await inv.reserve({ schedule: schedule._id, travelDate: input.travelDate, booking: booking._id, seats, seg }, session);
        if (coupon) await reserveUse(coupon.coupon._id, session);
        await Payment.create([{
          booking: booking._id, kind: 'payment', amount: fare.total, method: input.paymentMethod,
          reference: (input.paymentReference || '').trim(), createdBy: admin._id,
        }], { session });
        created = booking;
      });
    } catch (e) {
      created = undefined;
      if (e.code === 11000 && /seats|schedule_1_travelDate_1_seatNo_1/.test(e.message)) {
        const taken = (await inv.takenSeats(schedule._id, input.travelDate, seg, seats)).seats;
        throw ApiError.conflict(`Seat(s) ${taken.join(', ') || seats.join(', ')} already booked. Please pick other seats.`);
      }
      if (e.code === 11000 && attempt < 2) continue; // bookingNo / PNR collision – retry with new codes
      throw e;
    }
  }
  const result = await getBooking(created._id);
  await bookingAlerts.created(result, admin._id);
  if (coupon) await couponLimitCheck(coupon.coupon._id).catch(() => {});
  return result;
}

const VIEWS = ['upcoming', 'completed', 'cancelled', 'rescheduled'];

function viewFilter(view, now = new Date()) {
  if (view === 'upcoming') return { status: 'confirmed', ...aheadFilter(now) };
  if (view === 'completed') return { status: 'confirmed', ...leftFilter(now) };
  if (view === 'cancelled') return { status: 'cancelled' };
  if (view === 'rescheduled') return { 'reschedules.0': { $exists: true } };
  return {};
}

async function bookingSummary() {
  const now = new Date();
  const [counts, money30] = await Promise.all([
    Booking.aggregate([{
      $group: {
        _id: null,
        total: { $sum: 1 },
        upcoming: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'confirmed'] }, { $gt: [LEAVES_AT, now] }] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'confirmed'] }, { $lte: [LEAVES_AT, now] }] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        rescheduled: { $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ['$reschedules', []] } }, 0] }, 1, 0] } },
        seatsSold: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, { $size: '$seats' }, 0] } },
      },
    }]),
    Payment.aggregate([
      { $match: { status: 'success' } },
      { $group: { _id: '$kind', amount: { $sum: '$amount' }, n: { $sum: 1 } } },
    ]),
  ]);
  const c = counts[0] || { total: 0, upcoming: 0, completed: 0, cancelled: 0, rescheduled: 0, seatsSold: 0 };
  delete c._id;
  const sum = (k) => money30.find((m) => m._id === k) || { amount: 0, n: 0 };
  return { ...c, collected: money(sum('payment').amount), refunded: money(sum('refund').amount), refunds: sum('refund').n, net: money(sum('payment').amount - sum('refund').amount) };
}

async function listBookings(q) {
  const page = pagination(q);
  const filter = searchFilter(q.search, ['bookingNo', 'pnr', 'contact.name', 'contact.phone', 'contact.email', 'trip.fromCity', 'trip.toCity', 'trip.busRegNo', 'trip.operatorName']);
  const status = enumFilter(q.status, BOOKING_STATUS, 'Status');
  const paymentStatus = enumFilter(q.paymentStatus, PAYMENT_STATUS, 'Payment status');
  const view = enumFilter(q.view, VIEWS, 'View');
  const paymentMethod = enumFilter(q.paymentMethod, PAYMENT_METHODS, 'Payment method');
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (paymentMethod) filter.paymentMethod = paymentMethod;
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  if (q.travelFrom || q.travelTo) {
    if ((q.travelFrom && !dateRe.test(q.travelFrom)) || (q.travelTo && !dateRe.test(q.travelTo))) throw ApiError.badRequest('Dates must be YYYY-MM-DD.');
    filter.travelDate = { ...(q.travelFrom && { $gte: q.travelFrom }), ...(q.travelTo && { $lte: q.travelTo }) };
  }
  for (const k of ['operator', 'route', 'schedule']) {
    if (q[k]) {
      if (!mongoose.isValidObjectId(q[k])) throw ApiError.badRequest(`${k} filter is invalid.`);
      filter[k] = q[k];
    }
  }
  if (view) {
    const vf = viewFilter(view);
    if (filter.status && vf.status && filter.status !== vf.status) filter._id = null; // contradictory filters -> no rows
    Object.assign(filter, vf);
  }
  const sort = view === 'upcoming' ? { departureAt: 1 } : view === 'cancelled' ? { 'cancellation.at': -1 } : view === 'rescheduled' ? { updatedAt: -1 } : { createdAt: -1 };
  const [items, total, summary] = await Promise.all([
    Booking.find(filter).sort(sort).skip(page.skip).limit(page.limit).populate('cancellation.by', 'firstName lastName').lean(),
    Booking.countDocuments(filter),
    bookingSummary(),
  ]);
  return { ...pageResult(items, total, page), summary };
}

async function getBooking(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const booking = await Booking.findById(id).populate('createdBy', 'firstName lastName').populate('cancellation.by', 'firstName lastName').lean();
  if (!booking) throw ApiError.notFound('Booking not found.');
  const [payments, settings] = await Promise.all([
    Payment.find({ booking: booking._id }).sort({ createdAt: 1 }).populate('createdBy', 'firstName lastName').lean(),
    getSettingsDoc(),
  ]);
  booking.payments = payments;
  const paid = money(payments.filter((p) => p.kind === 'payment' && p.status === 'success').reduce((a, p) => a + p.amount, 0));
  const refunded = money(payments.filter((p) => p.kind === 'refund' && p.status === 'success').reduce((a, p) => a + p.amount, 0));
  booking.amounts = { paid, refunded, net: money(paid - refunded) };
  const departed = hasLeft(booking);
  const cutoffAt = policy.cutoffAt(settings, booking.departureAt);
  const percent = booking.status === 'confirmed' && !departed ? policy.refundPercent(settings, booking.departureAt) : 0;
  booking.actions = {
    canCancel: booking.status === 'confirmed' && !departed,
    canReschedule: booking.status === 'confirmed' && !departed,
    cancelCutoffAt: cutoffAt,
    // Policy refund if cancelled now: the refund slab's % of what was paid, minus the convenience fee.
    policyRefund: policy.policyAmount(paid - refunded - booking.fare.convenienceFee, percent),
    refundPercent: percent,
    maxRefund: money(paid - refunded),
  };
  return booking;
}

/**
 * Online (Razorpay) payments: sends `refund` back to the original method before the booking is changed.
 * A short lock on the booking stops two admins refunding the same booking at once. Returns the refund id ('' if none).
 */
async function gatewayRefund(booking, ledger, refund, reason) {
  const onlinePay = booking.channel === 'online' ? ledger.find((p) => p.kind === 'payment' && /^pay_/.test(p.reference || '')) : null;
  if (!(refund > 0 && onlinePay)) return '';
  const lockedAt = new Date();
  const lock = await Booking.updateOne(
    { _id: booking._id, status: 'confirmed', $or: [{ refundLockAt: null }, { refundLockAt: { $lt: new Date(Date.now() - 2 * 60 * 1000) } }] },
    { $set: { refundLockAt: lockedAt } }
  );
  if (!lock.modifiedCount) throw ApiError.conflict('This booking is already being cancelled. Please wait a moment and refresh.');
  try {
    const rf = await payments.refund(onlinePay.reference, refund, { booking: booking.bookingNo, reason: String(reason || '').trim().slice(0, 200) });
    return rf.id;
  } catch (e) {
    await Booking.updateOne({ _id: booking._id, refundLockAt: lockedAt }, { $set: { refundLockAt: null } });
    throw e;
  }
}

/**
 * Cancel only some passengers (seats) of a booking. Their share of the fare (by seat price) is refunded
 * by the refund policy; the rest of the booking stays confirmed. All seats → the whole booking is cancelled.
 */
async function cancelSeats(id, { seats, reason, refundAmount }, by) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const booking = await Booking.findById(id);
  if (!booking) throw ApiError.notFound('Booking not found.');
  const pick = [...new Set((seats || []).map((x) => String(x).trim()))];
  if (!pick.length || pick.length >= booking.seats.length) return cancelBooking(id, { reason, refundAmount }, by);
  const bad = pick.filter((x) => !booking.seats.includes(x));
  if (bad.length) throw ApiError.badRequest(`Seat(s) ${bad.join(', ')} are not on this booking.`);
  if (booking.status !== 'confirmed') throw ApiError.badRequest('Only confirmed bookings can be cancelled.');
  if (hasLeft(booking)) throw ApiError.badRequest('This trip has already departed and cannot be cancelled.');

  const settings = await getSettingsDoc();
  const ledger = await Payment.find({ booking: booking._id, status: 'success' }).lean();
  const netPaid = money(ledger.reduce((a, p) => a + (p.kind === 'payment' ? p.amount : -p.amount), 0));
  const price = { seatFare: booking.fare.seatFare, sleeperFare: booking.fare.sleeperFare };
  const share = seatTotalOf(price, pick) / Math.max(1, seatTotalOf(price, booking.seats));
  const maxForSeats = money(netPaid * share);
  const policyRefund = policy.policyAmount((netPaid - booking.fare.convenienceFee) * share, policy.refundPercent(settings, booking.departureAt));
  let refund = policyRefund;
  if (refundAmount !== undefined) {
    if (refundAmount > maxForSeats) throw ApiError.badRequest(`Refund for these seats cannot be more than ₹${maxForSeats}.`);
    refund = money(refundAmount);
  }
  const why = String(reason || '').trim() || 'Passenger cancelled';
  const refundReference = await gatewayRefund(booking, ledger, refund, why);
  const gone = booking.passengers.filter((p) => pick.includes(p.seatNo));
  await mongoose.connection.transaction(async (session) => {
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: 'confirmed', seats: { $all: pick } },
      {
        $pull: { passengers: { seatNo: { $in: pick } }, seats: { $in: pick } },
        $push: { cancelledPassengers: { $each: gone.map((p) => ({ name: p.name, age: p.age, gender: p.gender, seatNo: p.seatNo, at: new Date(), by: by?._id, reason: why, refundAmount: money(refund / gone.length) })) } },
        $set: { refundLockAt: null, ...(refund > 0 && { paymentStatus: 'partially_refunded' }) },
      },
      { session, new: true }
    );
    if (!updated) throw ApiError.conflict('This booking was changed by someone else. Reload and try again.');
    await Seat.deleteMany({ booking: booking._id, seatNo: { $in: pick } }, { session });
    if (refund > 0) {
      await Payment.create([{ booking: booking._id, kind: 'refund', amount: refund, method: booking.paymentMethod, reference: refundReference, createdBy: by?._id }], { session });
    }
  });
  const result = await getBooking(booking._id);
  const { customerAlerts: ca } = require('./notification.service');
  await ca.partCancelled(result, pick, refund);
  return { booking: result, policyRefund, refund };
}

/** Refund policy: before the cut-off → everything except the convenience fee; after → nothing. Admin may override. */
async function cancelBooking(id, { reason, refundAmount, fullRefund = false, tripCancelled = false }, admin) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const settings = await getSettingsDoc();
  const booking = await Booking.findById(id);
  if (!booking) throw ApiError.notFound('Booking not found.');
  if (booking.status !== 'confirmed') throw ApiError.badRequest('Only confirmed bookings can be cancelled.');
  if (hasLeft(booking)) throw ApiError.badRequest('This trip has already departed and cannot be cancelled.');

  const ledger = await Payment.find({ booking: booking._id, status: 'success' }).lean();
  const netPaid = money(ledger.reduce((a, p) => a + (p.kind === 'payment' ? p.amount : -p.amount), 0));
  const policyRefund = policy.policyAmount(netPaid - booking.fare.convenienceFee, policy.refundPercent(settings, booking.departureAt));
  // The operator cancelled the trip: everything paid comes back, convenience fee included.
  let refund = fullRefund ? netPaid : policyRefund;
  if (refundAmount !== undefined) {
    if (refundAmount > netPaid) throw ApiError.badRequest(`Refund cannot be more than the amount paid (₹${netPaid}).`);
    refund = money(refundAmount);
  }

  const refundReference = await gatewayRefund(booking, ledger, refund, reason);

  await mongoose.connection.transaction(async (session) => {
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: 'confirmed' },
      {
        $set: {
          status: 'cancelled',
          paymentStatus: refund <= 0 ? 'paid' : refund >= netPaid ? 'refunded' : 'partially_refunded',
          cancellation: { at: new Date(), by: admin._id, reason: reason.trim(), refundAmount: refund, refundReference },
          refundLockAt: null,
        },
      },
      { session, new: true }
    );
    if (!updated) throw ApiError.conflict('This booking was already cancelled.');
    await Seat.deleteMany({ booking: booking._id }, { session });
    if (booking.fare.coupon) await releaseUse(booking.fare.coupon, session);
    if (refund > 0) {
      await Payment.create([{ booking: booking._id, kind: 'refund', amount: refund, method: booking.paymentMethod, reference: refundReference, createdBy: admin._id }], { session });
    }
  });
  // An open customer request is answered by this cancellation.
  await Booking.updateOne(
    { _id: booking._id, 'cancelRequest.status': 'pending' },
    { $set: { 'cancelRequest.status': 'approved', 'cancelRequest.decidedAt': new Date(), 'cancelRequest.decidedBy': admin._id } }
  );
  const result = await getBooking(booking._id);
  await bookingAlerts.cancelled(result, refund, admin._id);
  await customerAlerts.cancelled(result, refund, tripCancelled ? reason : '');
  return { booking: result, policyRefund, refund };
}

/**
 * Move a confirmed booking to another trip on the SAME route (other date, time or bus) and/or other seats.
 * The fare is re-priced at the new trip's fare; the convenience fee already paid is kept.
 * A higher fare is collected (payment row), a lower one refunded (refund row) – all in one transaction.
 */
async function rescheduleBooking(id, input, admin) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const settings = await getSettingsDoc();
  const booking = await Booking.findById(id);
  if (!booking) throw ApiError.notFound('Booking not found.');
  if (booking.status !== 'confirmed') throw ApiError.badRequest('Only confirmed bookings can be rescheduled.');
  if (hasLeft(booking)) throw ApiError.badRequest('This trip has already departed and cannot be rescheduled.');

  const { schedule, route, bus, operator, departureAt, boardAt } = await loadTrip(input.scheduleId, input.travelDate, { boarding: booking.boardingPoint, dropping: booking.droppingPoint });
  if (String(route._id) !== String(booking.route)) throw ApiError.badRequest('A booking can only be moved to a trip on the same route. Cancel and re-book for a different route.');

  const seats = input.seats.map((x) => x.trim());
  if (seats.length !== booking.passengers.length) throw ApiError.badRequest(`Pick exactly ${booking.passengers.length} seat(s), one per passenger.`);
  if (new Set(seats).size !== seats.length) throw ApiError.badRequest('Each passenger needs a different seat.');
  const invalid = seats.filter((x) => !bus.seatNumbers.includes(x));
  if (invalid.length) throw ApiError.badRequest(`Seat(s) ${invalid.join(', ')} do not exist on this bus.`);
  const sameTrip = String(schedule._id) === String(booking.schedule) && input.travelDate === booking.travelDate;
  if (sameTrip && seats.join() === booking.seats.join()) throw ApiError.badRequest('Nothing to change: same trip and same seats.');
  const seg = inv.segOfBooking(route, booking.boardingPoint, booking.droppingPoint);
  await assertNotHeld(schedule._id, input.travelDate, seats, null, seg);

  // New trip is priced the same way as a new booking (rules + surge on current occupancy).
  // Same boarding / dropping stops as before (the route does not change).
  const price = await priceSchedule(schedule, route, bus, operator, input.travelDate, settings, { boarding: booking.boardingPoint, dropping: booking.droppingPoint });
  // A coupon on the booking is re-applied with the same terms on the new seat total.
  const keep = booking.fare.couponCode && booking.fare.couponRule?.discountType
    ? { code: booking.fare.couponCode, id: booking.fare.coupon, rule: booking.fare.couponRule.toObject ? booking.fare.couponRule.toObject() : booking.fare.couponRule }
    : null;
  const fare = computeFare(price, seats, settings, booking.fare.convenienceFee, keep);
  const diff = money(fare.total - booking.fare.total);
  const method = input.paymentMethod || booking.paymentMethod;
  const entry = {
    at: new Date(), by: admin._id, reason: (input.reason || '').trim(),
    from: { schedule: booking.schedule, travelDate: booking.travelDate, departureTime: booking.trip.departureTime, busRegNo: booking.trip.busRegNo, seats: booking.seats },
    to: { schedule: schedule._id, travelDate: input.travelDate, departureTime: schedule.departureTime, busRegNo: bus.regNo, seats },
    fareDifference: diff,
  };

  try {
    await mongoose.connection.transaction(async (session) => {
      const updated = await Booking.findOneAndUpdate(
        { _id: booking._id, status: 'confirmed', updatedAt: booking.updatedAt },
        {
          $set: {
            schedule: schedule._id, bus: bus._id, operator: operator._id, trip: tripSnapshot(schedule, route, bus, operator),
            travelDate: input.travelDate, departureAt, boardAt, seats,
            passengers: booking.passengers.map((p, i) => ({ ...p.toObject(), seatNo: seats[i] })),
            fare,
          },
          $push: { reschedules: entry },
        },
        { session, new: true }
      );
      if (!updated) throw ApiError.conflict('This booking was changed by someone else. Reload and try again.');
      await Seat.deleteMany({ booking: booking._id }, { session });
      await inv.reserve({ schedule: schedule._id, travelDate: input.travelDate, booking: booking._id, seats, seg }, session);
      if (diff !== 0) {
        await Payment.create([{
          booking: booking._id, kind: diff > 0 ? 'payment' : 'refund', amount: Math.abs(diff), method,
          reference: (input.paymentReference || '').trim(), createdBy: admin._id,
        }], { session });
      }
    });
  } catch (e) {
    if (e.code === 11000 && /schedule_1_travelDate_1_seatNo_1/.test(e.message)) {
      throw ApiError.conflict('One or more of the selected seats were just booked. Please pick other seats.');
    }
    throw e;
  }
  const result = await getBooking(booking._id);
  await bookingAlerts.rescheduled(result, diff, admin._id);
  await customerAlerts.rescheduled(result);
  return { booking: result, fareDifference: diff };
}

/** Money ledger rows (payments / refunds) with their booking, newest first. */
async function listPayments(q) {
  const page = pagination(q);
  const filter = {};
  const kind = enumFilter(q.kind, ['payment', 'refund'], 'Kind');
  const method = enumFilter(q.method, PAYMENT_METHODS, 'Method');
  if (kind) filter.kind = kind;
  if (method) filter.method = method;
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  if (q.from || q.to) {
    if ((q.from && !dateRe.test(q.from)) || (q.to && !dateRe.test(q.to))) throw ApiError.badRequest('Dates must be YYYY-MM-DD.');
    filter.createdAt = { ...(q.from && { $gte: istToDate(q.from) }), ...(q.to && { $lt: istToDate(addDays(q.to, 1)) }) };
  }
  if (typeof q.search === 'string' && q.search.trim()) {
    const ids = await Booking.find(searchFilter(q.search, ['bookingNo', 'pnr', 'contact.name', 'contact.phone'])).limit(500).distinct('_id');
    filter.$or = [{ booking: { $in: ids } }, ...searchFilter(q.search, ['reference']).$or];
  }
  const since = new Date(Date.now() - 30 * 86400 * 1000);
  const [items, total, totals] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit)
      .populate('booking', 'bookingNo pnr contact trip travelDate status paymentStatus cancellation.reason fare.total')
      .populate('createdBy', 'firstName lastName').lean(),
    Payment.countDocuments(filter),
    Payment.aggregate([
      { $match: { status: 'success', ...(kind && { kind }), ...(method && { method }), ...(filter.createdAt && { createdAt: filter.createdAt }) } },
      { $group: { _id: '$kind', amount: { $sum: '$amount' }, n: { $sum: 1 }, last30: { $sum: { $cond: [{ $gte: ['$createdAt', since] }, '$amount', 0] } } } },
    ]),
  ]);
  const t = (k) => totals.find((x) => x._id === k) || { amount: 0, n: 0, last30: 0 };
  const byMethod = await Payment.aggregate([
    { $match: { status: 'success', ...(filter.createdAt && { createdAt: filter.createdAt }) } },
    { $group: { _id: '$method', net: { $sum: { $cond: [{ $eq: ['$kind', 'refund'] }, { $multiply: ['$amount', -1] }, '$amount'] } }, n: { $sum: 1 } } },
    { $sort: { net: -1 } },
  ]);
  const summary = {
    byMethod: byMethod.map((m) => ({ method: m._id, net: money(m.net), count: m.n })),
    payments: { count: t('payment').n, amount: money(t('payment').amount), last30d: money(t('payment').last30) },
    refunds: { count: t('refund').n, amount: money(t('refund').amount), last30d: money(t('refund').last30) },
  };
  return { ...pageResult(items, total, page), summary };
}

module.exports = { cancelSeats, loadTrip, boardTime, pickStop, computeFare, seatTotalOf, tripSnapshot, quoteBooking, createBooking, listBookings, getBooking, cancelBooking, rescheduleBooking, seatMap, searchTrips, listPayments };
