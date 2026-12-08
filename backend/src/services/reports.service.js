const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Operator = require('../models/Operator');
const ApiError = require('../utils/ApiError');
const { TIMEZONE } = require('../utils/constants');
const { todayIST, istToDate, addDays } = require('../utils/time');

const money = (n) => Math.round((n || 0) * 100) / 100;
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const change = (now, before) => (before ? Math.round(((now - before) / before) * 1000) / 10 : now ? null : 0);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000) + 1;

function parseRange(q) {
  const bad = (d) => d && (!DATE_RE.test(d) || new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) !== d);
  const real = (d) => { try { return !bad(d); } catch (_) { return false; } };
  if (!real(q.from) || !real(q.to)) throw ApiError.badRequest('Dates must be real dates in YYYY-MM-DD.');
  const to = q.to || todayIST();
  const from = q.from || addDays(to, -29);
  if (from > to) throw ApiError.badRequest('"From" date must be on or before the "To" date.');
  const days = daysBetween(from, to);
  if (days > 366) throw ApiError.badRequest('Pick a range of at most 366 days.');
  return { from, to, days };
}

/** Sales numbers for bookings MADE in [start, end): value, counts, tickets, customers. */
async function salesTotals(start, end) {
  const [b] = await Booking.aggregate([
    { $match: { createdAt: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: null,
        bookings: { $sum: 1 },
        cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        grossValue: { $sum: '$fare.total' },
        liveValue: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$fare.total', 0] } },
        tickets: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, { $size: '$seats' }, 0] } },
        customers: { $addToSet: '$contact.phone' },
      },
    },
  ]);
  const [ledger] = await Payment.aggregate([
    { $match: { status: 'success', createdAt: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: null,
        collected: { $sum: { $cond: [{ $eq: ['$kind', 'payment'] }, '$amount', 0] } },
        refunded: { $sum: { $cond: [{ $eq: ['$kind', 'refund'] }, '$amount', 0] } },
      },
    },
  ]);
  const live = (b?.bookings || 0) - (b?.cancelled || 0);
  return {
    bookings: b?.bookings || 0,
    cancelled: b?.cancelled || 0,
    cancellationRate: pct(b?.cancelled || 0, b?.bookings || 0),
    grossValue: money(b?.grossValue),
    tickets: b?.tickets || 0,
    customers: b?.customers?.length || 0,
    avgBookingValue: live ? money((b?.liveValue || 0) / live) : 0,
    collected: money(ledger?.collected),
    refunded: money(ledger?.refunded),
    netRevenue: money((ledger?.collected || 0) - (ledger?.refunded || 0)),
  };
}

/** Seats sold vs seats offered on trips that had at least one live booking, by travel date. */
async function tripOccupancy(from, to) {
  const trips = await Booking.aggregate([
    { $match: { status: 'confirmed', travelDate: { $gte: from, $lte: to } } },
    { $group: { _id: { schedule: '$schedule', travelDate: '$travelDate', bus: '$bus' }, seats: { $sum: { $size: '$seats' } }, route: { $first: '$route' }, operator: { $first: '$operator' } } },
  ]);
  const buses = await Bus.find({ _id: { $in: [...new Set(trips.map((t) => String(t._id.bus)))] } }).select('totalSeats').lean();
  const cap = new Map(buses.map((b) => [String(b._id), b.totalSeats || 0]));
  return trips.map((t) => ({ route: String(t.route), operator: String(t.operator), seats: t.seats, capacity: cap.get(String(t._id.bus)) || t.seats }));
}
const occupancyOf = (trips) => {
  const seats = trips.reduce((a, t) => a + t.seats, 0);
  const capacity = trips.reduce((a, t) => a + t.capacity, 0);
  return { trips: trips.length, seatsSold: seats, seatsOffered: capacity, rate: pct(seats, capacity) };
};

/**
 * Everything the Reports & Analytics page shows, for one date range (IST).
 * Sales (value, bookings, channels, routes, operators) use the booking date;
 * money (collected / refunded) uses the ledger date; occupancy uses the travel date.
 */
async function getReport(q = {}) {
  const { from, to, days } = parseRange(q);
  const start = istToDate(from);
  const end = istToDate(addDays(to, 1));
  const prevFrom = addDays(from, -days);
  const prevStart = istToDate(prevFrom);
  const made = { createdAt: { $gte: start, $lt: end } };
  const bucket = days <= 62 ? 'day' : 'month';
  const fmt = bucket === 'day' ? '%Y-%m-%d' : '%Y-%m';
  const period = { $dateToString: { format: fmt, date: '$createdAt', timezone: TIMEZONE } };

  const [now, prev, trips, prevTrips, bookingTrend, moneyTrend, channels, methods, fareParts, routeRows, operatorRows] = await Promise.all([
    salesTotals(start, end),
    salesTotals(prevStart, start),
    tripOccupancy(from, to),
    tripOccupancy(prevFrom, addDays(from, -1)),
    Booking.aggregate([
      { $match: made },
      {
        $group: {
          _id: period,
          bookings: { $sum: 1 },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          tickets: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, { $size: '$seats' }, 0] } },
          value: { $sum: '$fare.total' },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { status: 'success', ...made } },
      {
        $group: {
          _id: period,
          collected: { $sum: { $cond: [{ $eq: ['$kind', 'payment'] }, '$amount', 0] } },
          refunded: { $sum: { $cond: [{ $eq: ['$kind', 'refund'] }, '$amount', 0] } },
        },
      },
    ]),
    Booking.aggregate([
      { $match: made },
      { $group: { _id: '$channel', bookings: { $sum: 1 }, value: { $sum: '$fare.total' } } },
      { $sort: { bookings: -1 } },
    ]),
    Payment.aggregate([
      { $match: { status: 'success', ...made } },
      {
        $group: {
          _id: '$method',
          collected: { $sum: { $cond: [{ $eq: ['$kind', 'payment'] }, '$amount', 0] } },
          refunded: { $sum: { $cond: [{ $eq: ['$kind', 'refund'] }, '$amount', 0] } },
          count: { $sum: { $cond: [{ $eq: ['$kind', 'payment'] }, 1, 0] } },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { ...made, status: 'confirmed' } },
      {
        $group: {
          _id: null, seatSales: { $sum: '$fare.seatTotal' }, discounts: { $sum: '$fare.discount' },
          convenienceFees: { $sum: '$fare.convenienceFee' }, gst: { $sum: '$fare.gst' }, total: { $sum: '$fare.total' },
        },
      },
    ]),
    Booking.aggregate([
      { $match: made },
      {
        $group: {
          _id: '$route', bookings: { $sum: 1 },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          tickets: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, { $size: '$seats' }, 0] } },
          value: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$fare.total', 0] } },
          from: { $first: '$trip.fromCity' }, to: { $first: '$trip.toCity' },
        },
      },
      { $sort: { value: -1, bookings: -1 } },
    ]),
    Booking.aggregate([
      { $match: made },
      {
        $group: {
          _id: '$operator', bookings: { $sum: 1 },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          tickets: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, { $size: '$seats' }, 0] } },
          value: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$fare.total', 0] } },
          name: { $last: '$trip.operatorName' }, buses: { $addToSet: '$bus' },
        },
      },
      { $sort: { value: -1, bookings: -1 } },
    ]),
  ]);

  // Trend with every period present.
  const keys = [];
  if (bucket === 'day') for (let d = from; d <= to; d = addDays(d, 1)) keys.push(d);
  else for (let m = from.slice(0, 7); m <= to.slice(0, 7); ) {
    keys.push(m);
    const [y, mm] = m.split('-').map(Number);
    m = mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, '0')}`;
  }
  const bMap = new Map(bookingTrend.map((r) => [r._id, r]));
  const mMap = new Map(moneyTrend.map((r) => [r._id, r]));
  const trend = keys.map((k) => ({
    period: k,
    bookings: bMap.get(k)?.bookings || 0,
    cancelled: bMap.get(k)?.cancelled || 0,
    tickets: bMap.get(k)?.tickets || 0,
    value: money(bMap.get(k)?.value),
    collected: money(mMap.get(k)?.collected),
    refunded: money(mMap.get(k)?.refunded),
    net: money((mMap.get(k)?.collected || 0) - (mMap.get(k)?.refunded || 0)),
  }));

  const occ = occupancyOf(trips);
  const prevOcc = occupancyOf(prevTrips);
  const routeDocs = await Route.find({ _id: { $in: routeRows.map((r) => r._id) } }).select('code fromCity toCity').lean();
  const routeMap = new Map(routeDocs.map((r) => [String(r._id), r]));
  const opDocs = await Operator.find({ _id: { $in: operatorRows.map((r) => r._id) } }).select('name').lean();
  const opMap = new Map(opDocs.map((o) => [String(o._id), o]));
  const f = fareParts[0] || {};

  return {
    range: { from, to, days, bucket, previous: { from: prevFrom, to: addDays(from, -1) }, timezone: TIMEZONE },
    overview: {
      ...now,
      occupancy: occ.rate,
      change: {
        grossValue: change(now.grossValue, prev.grossValue),
        bookings: change(now.bookings, prev.bookings),
        tickets: change(now.tickets, prev.tickets),
        customers: change(now.customers, prev.customers),
        netRevenue: change(now.netRevenue, prev.netRevenue),
        cancellationRate: Math.round((now.cancellationRate - prev.cancellationRate) * 10) / 10,
        occupancy: Math.round((occ.rate - prevOcc.rate) * 10) / 10,
      },
    },
    occupancy: occ,
    trend,
    channels: channels.map((c) => ({ channel: c._id, bookings: c.bookings, value: money(c.value), share: pct(c.bookings, now.bookings) })),
    paymentMethods: methods
      .map((m) => ({ method: m._id, payments: m.count, collected: money(m.collected), refunded: money(m.refunded), net: money(m.collected - m.refunded) }))
      .sort((a, b) => b.net - a.net),
    revenue: {
      collected: now.collected, refunded: now.refunded, net: now.netRevenue,
      seatSales: money(f.seatSales), discounts: money(f.discounts), convenienceFees: money(f.convenienceFees), gst: money(f.gst), liveBookingValue: money(f.total),
    },
    routes: routeRows.map((r) => {
      const doc = routeMap.get(String(r._id));
      const o = occupancyOf(trips.filter((t) => t.route === String(r._id)));
      return {
        routeId: r._id, code: doc?.code || '—', from: doc?.fromCity || r.from, to: doc?.toCity || r.to,
        bookings: r.bookings, cancelled: r.cancelled, cancellationRate: pct(r.cancelled, r.bookings), tickets: r.tickets, value: money(r.value),
        occupancy: o.trips ? o.rate : null,
      };
    }),
    operators: operatorRows.map((r) => {
      const o = occupancyOf(trips.filter((t) => t.operator === String(r._id)));
      return {
        operatorId: r._id, name: opMap.get(String(r._id))?.name || r.name, buses: r.buses.length,
        bookings: r.bookings, cancelled: r.cancelled, cancellationRate: pct(r.cancelled, r.bookings), tickets: r.tickets, value: money(r.value),
        share: pct(r.value, routeRows.reduce((a, x) => a + x.value, 0)),
        occupancy: o.trips ? o.rate : null,
      };
    }),
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { getReport };
