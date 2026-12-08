const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const User = require('../models/User');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const ApiError = require('../utils/ApiError');
const { TIMEZONE } = require('../utils/constants');
const { todayIST, istToDate, addDays } = require('../utils/time');

const RANGES = { week: 7, month: 30, quarter: 90 };

const pctChange = (now, before) => {
  if (!before) return now ? null : 0; // null = "new" (no baseline)
  return Math.round(((now - before) / before) * 1000) / 10;
};

async function netRevenue(from, to) {
  const rows = await Payment.aggregate([
    { $match: { status: 'success', createdAt: { $gte: from, $lt: to } } },
    { $group: { _id: '$kind', total: { $sum: '$amount' } } },
  ]);
  const by = Object.fromEntries(rows.map((r) => [r._id, r.total]));
  return Math.round(((by.payment || 0) - (by.refund || 0)) * 100) / 100;
}

/**
 * All dashboard numbers in one call. Day buckets are calendar days in India time.
 * range: week (7 days) | month (30 days) | quarter (90 days), always ending today.
 */
async function getDashboard(rangeKey = 'month') {
  const days = RANGES[rangeKey];
  if (!days) throw ApiError.badRequest(`range must be one of: ${Object.keys(RANGES).join(', ')}.`);

  const today = todayIST();
  const firstDay = addDays(today, -(days - 1));
  const start = istToDate(firstDay);
  const end = istToDate(addDays(today, 1));
  const prevStart = istToDate(addDays(firstDay, -days));

  const inRange = { createdAt: { $gte: start, $lt: end } };
  const inPrev = { createdAt: { $gte: prevStart, $lt: start } };

  const [
    bookingsNow, bookingsPrev, bookingsAllTime,
    revenueNow, revenuePrev, revenueAllTime,
    customers, newCustomers, newCustomersPrev,
    busCounts, activeRoutes, newRoutes,
    statusRows, trendBookings, trendRevenue, recent, topRoutes,
  ] = await Promise.all([
    Booking.countDocuments(inRange),
    Booking.countDocuments(inPrev),
    Booking.estimatedDocumentCount(),
    netRevenue(start, end),
    netRevenue(prevStart, start),
    netRevenue(new Date(0), end),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'customer', ...inRange }),
    User.countDocuments({ role: 'customer', ...inPrev }),
    Bus.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Route.countDocuments({ status: 'active' }),
    Route.countDocuments(inRange),
    Booking.aggregate([
      { $match: inRange },
      { $group: { _id: { status: '$status', payment: '$paymentStatus' }, n: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: inRange },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } }, n: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { status: 'success', ...inRange } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
          net: { $sum: { $cond: [{ $eq: ['$kind', 'refund'] }, { $multiply: ['$amount', -1] }, '$amount'] } },
        },
      },
    ]),
    Booking.find().sort({ createdAt: -1 }).limit(6)
      .select('bookingNo pnr contact.name contact.phone trip.fromCity trip.toCity trip.operatorName travelDate fare.total status paymentStatus createdAt')
      .lean(),
    Booking.aggregate([
      { $match: { ...inRange, status: 'confirmed' } },
      { $group: { _id: '$route', bookings: { $sum: 1 }, seats: { $sum: { $size: '$seats' } }, revenue: { $sum: '$fare.total' }, from: { $first: '$trip.fromCity' }, to: { $first: '$trip.toCity' } } },
      { $sort: { bookings: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
  ]);

  // Daily series with zero-filled gaps.
  const bMap = Object.fromEntries(trendBookings.map((r) => [r._id, r.n]));
  const rMap = Object.fromEntries(trendRevenue.map((r) => [r._id, r.net]));
  const trend = Array.from({ length: days }, (_, i) => {
    const date = addDays(firstDay, i);
    return { date, bookings: bMap[date] || 0, revenue: Math.round((rMap[date] || 0) * 100) / 100 };
  });

  // Status: confirmed / cancelled(no refund) / refunded (full or partial).
  const status = { confirmed: 0, cancelled: 0, refunded: 0 };
  statusRows.forEach(({ _id, n }) => {
    if (_id.status === 'confirmed') status.confirmed += n;
    else if (_id.payment === 'refunded' || _id.payment === 'partially_refunded') status.refunded += n;
    else status.cancelled += n;
  });

  const buses = Object.fromEntries(busCounts.map((b) => [b._id, b.n]));
  const totalBuses = (buses.active || 0) + (buses.maintenance || 0) + (buses.inactive || 0);

  return {
    range: { key: rangeKey, days, from: firstDay, to: today, timezone: TIMEZONE },
    kpis: {
      bookings: { value: bookingsNow, change: pctChange(bookingsNow, bookingsPrev), allTime: bookingsAllTime },
      revenue: { value: revenueNow, change: pctChange(revenueNow, revenuePrev), allTime: revenueAllTime },
      customers: { value: customers, newInRange: newCustomers, change: pctChange(newCustomers, newCustomersPrev) },
      buses: { value: totalBuses, active: buses.active || 0, maintenance: buses.maintenance || 0, inactive: buses.inactive || 0 },
      routes: { active: activeRoutes, newInRange: newRoutes },
    },
    trend,
    status,
    recentBookings: recent,
    topRoutes: topRoutes.map((r) => ({
      routeId: r._id, from: r.from, to: r.to, bookings: r.bookings, seats: r.seats, revenue: Math.round(r.revenue * 100) / 100,
    })),
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { getDashboard, RANGES };
