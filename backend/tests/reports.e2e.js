/**
 * Reports & Analytics: totals, trend, routes, operators, occupancy E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end.
 *
 * Run:  npm run test:reports
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Booking = require('../src/models/Booking');
const Operator = require('../src/models/Operator');
const Bus = require('../src/models/Bus');
const Route = require('../src/models/Route');
const Schedule = require('../src/models/Schedule');
const Seat = require('../src/models/Seat');
const FareRule = require('../src/models/FareRule');
const PriceLog = require('../src/models/PriceLog');
const Coupon = require('../src/models/Coupon');
const { getSettingsDoc } = require('../src/services/settings.service');
const Payment = require('../src/models/Payment');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays, weekdayOf } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const ids = { op: null, bus: null, route: null, schedule: null, rules: [], coupons: [] };
let dynamicBefore = null;
let BASE;

async function call(method, url, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await res.json(); } catch (_) { /* empty */ }
  return { status: res.status, body: json };
}

async function test(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
    console.log(`PASS  ${name}${detail ? `  -> ${detail}` : ''}`);
  } catch (e) {
    results.push({ name, ok: false, detail: e.message });
    console.log(`FAIL  ${name}  -> ${e.message}`);
  }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }
function expectStatus(r, code) {
  expect(r.status === code, `expected HTTP ${code}, got ${r.status}: ${JSON.stringify(r.body)}`);
}

async function makeUser(tag, role, extra = {}) {
  const u = await User.create({
    firstName: 'Report', lastName: tag, email: `lazybus.reports.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active', ...extra,
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await Promise.all([Coupon, FareRule, PriceLog, Schedule, Seat, Booking, Payment, User, Session].map((M) => M.syncIndexes()));
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running reports E2E (run ${RUN}) against ${BASE}\n`);

  const settings = await getSettingsDoc();
  const admin = await makeUser('admin', 'admin');
  const T = admin.token;
  const date = addDays(todayIST(), 3);
  const wd = weekdayOf(date);
  const post = (url, body) => call('POST', url, { token: T, body });

  // Fixture: operator → 10-seat bus → route → daily schedule at ₹799
  const op = (await post('/admin/operators', { name: `Report Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await post('/admin/buses', { operator: op._id, name: 'Price Coach', regNo: `RP ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 10 })).body.data.item; ids.bus = bus._id;
  const route = (await post('/admin/routes', { code: `RPT-${RUN.slice(-5)}`, fromCity: `Rcity${RUN}`, toCity: `Scity${RUN}`, distanceKm: 100, durationMinutes: 120 })).body.data.item; ids.route = route._id;
  const sch = (await post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '23:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 799 })).body.data.item; ids.schedule = sch._id;

  const trip = async () => {
    const r = await call('GET', `/admin/trips?route=${route._id}&date=${date}`, { token: T });
    expectStatus(r, 200);
    return r.body.data.items.find((t) => t.scheduleId === sch._id);
  };


  const today = todayIST();
  const report = async (q = '') => {
    const r = await call('GET', `/admin/reports${q}`, { token: T });
    expectStatus(r, 200);
    return r.body.data;
  };
  const seats = (await call('GET', `/admin/schedules/${sch._id}/seats?date=${date}`, { token: T })).body.data.seatNumbers;
  let n = 0;
  const book = (count, channel = undefined) => post('/admin/bookings', {
    scheduleId: sch._id, travelDate: date, paymentMethod: 'upi',
    contact: { name: 'Report Tester', phone: `98765${String(10000 + n).slice(-5)}` },
    passengers: Array.from({ length: count }, (_, i) => ({ name: `Rider ${i + 1}`, age: 30, gender: 'female', seatNo: seats[n++] })),
  });

  const before = await report();
  let b1, b2;

  await test('Default range is last 30 days, by day, with previous period', async () => {
    expect(before.range.days === 30 && before.range.to === today && before.range.bucket === 'day', JSON.stringify(before.range));
    expect(before.trend.length === 30, `trend ${before.trend.length}`);
    expect(before.range.previous.to === addDays(before.range.from, -1), 'previous period ends the day before');
    return `${before.range.from} → ${before.range.to}`;
  });

  await test('Range validation', async () => {
    const rs = await Promise.all([
      call('GET', '/admin/reports?from=2026-13-01', { token: T }),
      call('GET', `/admin/reports?from=${today}&to=${addDays(today, -5)}`, { token: T }),
      call('GET', `/admin/reports?from=${addDays(today, -400)}&to=${today}`, { token: T }),
    ]);
    rs.forEach((x, i) => expect(x.status === 400, `case ${i + 1} -> ${x.status}`));
    return rs.map((x) => x.body.message).join(' | ');
  });

  await test('Long range is grouped by month', async () => {
    const r = await report(`?from=${addDays(today, -120)}&to=${today}`);
    expect(r.range.bucket === 'month' && r.trend.length >= 4 && r.trend.length <= 5, `bucket ${r.range.bucket} n=${r.trend.length}`);
    return r.trend.map((t) => t.period).join(', ');
  });

  await test('New bookings + a cancellation move every total by the right amount', async () => {
    const x = await book(2); expectStatus(x, 201); b1 = x.body.data.booking;
    const y = await book(3); expectStatus(y, 201); b2 = y.body.data.booking;
    const c = await post(`/admin/bookings/${b2._id}/cancel`, { reason: 'Report test', refundAmount: 100 });
    expectStatus(c, 200);
    const after = await report();
    const d = (k) => Math.round((after.overview[k] - before.overview[k]) * 100) / 100;
    const gross = Math.round((b1.fare.total + b2.fare.total) * 100) / 100;
    expect(d('bookings') === 2 && d('cancelled') === 1, `bookings +${d('bookings')} cancelled +${d('cancelled')}`);
    expect(d('tickets') === 2, `tickets +${d('tickets')} (cancelled seats not counted)`);
    expect(d('grossValue') === gross, `gross +${d('grossValue')} want ${gross}`);
    expect(d('collected') === gross && d('refunded') === 100, `collected +${d('collected')} refunded +${d('refunded')}`);
    expect(d('netRevenue') === Math.round((gross - 100) * 100) / 100, `net +${d('netRevenue')}`);
    const t = (rep) => rep.trend.find((p) => p.period === today);
    expect(t(after).bookings - t(before).bookings === 2 && t(after).refunded - t(before).refunded === 100, 'today trend bucket');
    return `gross +₹${gross}, net +₹${d('netRevenue')}`;
  });

  await test('Route + operator rows for the fixture are exact', async () => {
    const r = await report();
    const route = r.routes.find((x) => x.routeId === ids.route);
    const op = r.operators.find((x) => x.operatorId === ids.op);
    expect(route && route.bookings === 2 && route.cancelled === 1 && route.cancellationRate === 50 && route.tickets === 2, `route ${JSON.stringify(route)}`);
    expect(route.value === b1.fare.total, `route value ${route.value}`);
    expect(op && op.bookings === 2 && op.buses === 1 && op.value === b1.fare.total, `operator ${JSON.stringify(op)}`);
    return `${route.code}: ${route.bookings} bookings, ${route.cancellationRate}% cancelled`;
  });

  await test('Occupancy uses travel date: 2 of 10 seats on the fixture trip', async () => {
    const r = await report(`?from=${date}&to=${date}`);
    const route = r.routes.find((x) => x.routeId === ids.route);
    // Booking date (today) is outside a range of only the travel date, so the route row may be missing; use a wide range instead.
    const wide = await report(`?from=${today}&to=${date}`);
    const wr = wide.routes.find((x) => x.routeId === ids.route);
    expect(wr && wr.occupancy === 20, `occupancy ${wr?.occupancy}`);
    expect(r.occupancy.trips >= 1 && r.occupancy.seatsSold >= 2, `trip occupancy ${JSON.stringify(r.occupancy)}`);
    return `route occupancy ${wr.occupancy}%${route ? '' : ' (no sales on travel day, as expected)'}`;
  });

  await test('Channel + payment method + revenue breakdown are consistent', async () => {
    const r = await report();
    const chTotal = r.channels.reduce((a, c) => a + c.bookings, 0);
    expect(chTotal === r.overview.bookings, `channels ${chTotal} vs ${r.overview.bookings}`);
    const net = Math.round(r.paymentMethods.reduce((a, m) => a + m.net, 0) * 100) / 100;
    expect(Math.abs(net - r.overview.netRevenue) < 0.05, `methods net ${net} vs ${r.overview.netRevenue}`);
    const rv = r.revenue;
    const parts = Math.round((rv.seatSales - rv.discounts + rv.convenienceFees + rv.gst) * 100) / 100;
    expect(Math.abs(parts - rv.liveBookingValue) < 0.05, `fare parts ${parts} vs ${rv.liveBookingValue}`);
    expect(r.paymentMethods.find((m) => m.method === 'upi'), 'upi row');
    return `channels ${r.channels.map((c) => `${c.channel} ${c.share}%`).join(', ')}`;
  });

  server.close();
}

async function cleanup() {
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Seat.deleteMany({ schedule: ids.schedule });
  await Booking.deleteMany({ _id: { $in: bookingIds } });
  await Schedule.deleteMany({ route: ids.route });
  await Route.deleteMany({ _id: ids.route });
  await Bus.deleteMany({ _id: ids.bus });
  await Operator.deleteMany({ _id: ids.op });
  await PriceLog.deleteMany({ by: { $in: userIds } });
  await Session.deleteMany({ user: { $in: userIds } });
  await User.deleteMany({ _id: { $in: userIds } });
}

main()
  .catch((e) => { console.error('Fatal:', e); results.push({ name: 'fatal', ok: false, detail: e.message }); })
  .finally(async () => {
    try { await cleanup(); console.log('\nTest data removed.'); } catch (e) { console.error('Cleanup error:', e.message); }
    const failed = results.filter((r) => !r.ok).length;
    console.log(`${results.length - failed}/${results.length} passed`);
    await mongoose.connection.close();
    process.exit(failed ? 1 : 0);
  });
