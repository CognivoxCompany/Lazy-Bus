/**
 * Operators / buses / routes / schedules / bookings / dashboard E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end.
 *
 * Run:  npm run test:fleet
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Operator = require('../src/models/Operator');
const Bus = require('../src/models/Bus');
const Route = require('../src/models/Route');
const Schedule = require('../src/models/Schedule');
const Seat = require('../src/models/Seat');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');
const Staff = require('../src/models/Staff');
const { issueSession } = require('../src/services/auth.service');
const { getSettingsDoc } = require('../src/services/settings.service');
const { todayIST, addDays, weekdayOf } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const ids = { operators: [], buses: [], routes: [], schedules: [], bookings: [] };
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

async function makeUser(tag, role) {
  const u = await User.create({
    firstName: 'Fleet', lastName: tag, email: `lazybus.fleet.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active',
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await Promise.all([Operator, Bus, Route, Schedule, Seat, Booking, Payment, Staff, User, Session].map((M) => M.syncIndexes()));
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running fleet + booking + dashboard E2E (run ${RUN}) against ${BASE}\n`);

  const settings = await getSettingsDoc();
  const admin = await makeUser('admin', 'admin');
  const customer = await makeUser('cust', 'customer');
  const T = admin.token;

  const dashBefore = (await call('GET', '/admin/dashboard?range=week', { token: T })).body.data;

  // ---------- Access ----------
  await test('Customer cannot reach fleet / booking / dashboard APIs', async () => {
    for (const p of ['/admin/operators', '/admin/buses', '/admin/routes', '/admin/schedules', '/admin/bookings', '/admin/dashboard']) {
      const r = await call('GET', p, { token: customer.token });
      expect(r.status === 403, `${p} -> ${r.status}`);
    }
    return '6 endpoints -> 403';
  });

  // ---------- Operators ----------
  let op;
  await test('Create operator', async () => {
    const r = await call('POST', '/admin/operators', { token: T, body: { name: `RS Travels ${RUN}`, ownerName: 'Rakesh Sharma', phone: '+91 98110 45678', email: 'OPS@rstravels.in', city: 'New Delhi', status: 'active', createdBy: customer.user._id.toString() } });
    expectStatus(r, 201);
    op = r.body.data.item; ids.operators.push(op._id);
    expect(op.email === 'ops@rstravels.in', 'email not normalised');
    expect(op.createdBy === admin.user._id.toString(), 'createdBy spoofed');
    return op.name;
  });
  await test('Duplicate operator name (case-insensitive) -> 409', async () => {
    const r = await call('POST', '/admin/operators', { token: T, body: { name: `rs travels ${RUN.toLowerCase()}` } });
    expectStatus(r, 409); return r.body.message;
  });
  await test('Operator validation', async () => {
    const r = await call('POST', '/admin/operators', { token: T, body: { name: '', email: 'bad', status: 'weird' } });
    expectStatus(r, 400); return Object.keys(r.body.details).join(', ');
  });
  await test('List + search operators', async () => {
    const r = await call('GET', `/admin/operators?search=${encodeURIComponent(RUN)}&limit=5`, { token: T });
    expectStatus(r, 200);
    expect(r.body.data.items.length === 1 && r.body.data.pagination.total === 1, 'search failed');
    const bad = await call('GET', '/admin/operators?search=(((&status=active', { token: T });
    expectStatus(bad, 200);
    return 'found by search; regex chars safe';
  });

  // ---------- Buses ----------
  let bus;
  await test('Create bus (reg no normalised, seats generated)', async () => {
    const r = await call('POST', '/admin/buses', { token: T, body: {
      operator: op._id, name: 'Volvo 9600 Multi-Axle', regNo: `up 16 ac ${RUN.slice(-4)}`, type: 'AC Seater',
      totalSeats: 40, model: 'Volvo 9600', year: 2024, amenities: ['AC', 'Wi-Fi', 'GPS'], gpsTracking: true,
    } });
    expectStatus(r, 201);
    bus = r.body.data.item; ids.buses.push(bus._id);
    expect(bus.regNo === `UP16AC${RUN.slice(-4)}`, `regNo ${bus.regNo}`);
    expect(bus.seatNumbers.length === 40 && bus.seatNumbers[0] === '1', 'seat numbers not generated');
    expect(bus.operator.name === op.name, 'operator not populated');
    return `${bus.regNo}, 40 seats`;
  });
  await test('Duplicate reg no (different spacing) -> 409', async () => {
    const r = await call('POST', '/admin/buses', { token: T, body: { operator: op._id, name: 'X', regNo: `UP-16-AC-${RUN.slice(-4)}`, type: 'AC Seater', totalSeats: 30 } });
    expectStatus(r, 409); return r.body.message;
  });
  await test('Bus with missing operator / bad amenity -> 400', async () => {
    const a = await call('POST', '/admin/buses', { token: T, body: { operator: '0123456789abcdef01234567', name: 'X', regNo: 'ZZ99ZZ0000', type: 'AC Seater', totalSeats: 30 } });
    expectStatus(a, 400);
    const b = await call('POST', '/admin/buses', { token: T, body: { operator: op._id, name: 'X', regNo: 'ZZ99ZZ0001', type: 'AC Seater', totalSeats: 30, amenities: ['Jacuzzi'] } });
    expectStatus(b, 400);
    return `${a.body.message} | ${b.body.message}`;
  });

  // ---------- Routes ----------
  let route;
  await test('Create route with ordered stops', async () => {
    const r = await call('POST', '/admin/routes', { token: T, body: {
      code: `del-jai-${RUN.slice(-4)}`, fromCity: 'Delhi', toCity: 'Jaipur', distanceKm: 280, durationMinutes: 330,
      stops: [
        { name: 'Kashmere Gate ISBT', city: 'Delhi', type: 'boarding', offsetMinutes: 0 },
        { name: 'Dhaula Kuan', city: 'Delhi', type: 'boarding', offsetMinutes: 40 },
        { name: 'Behror', city: 'Behror', type: 'both', offsetMinutes: 180 },
        { name: 'Sindhi Camp', city: 'Jaipur', type: 'dropping', offsetMinutes: 330 },
      ],
    } });
    expectStatus(r, 201);
    route = r.body.data.item; ids.routes.push(route._id);
    expect(route.code === `DEL-JAI-${RUN.slice(-4)}`, 'code not upper-cased');
    return `${route.code}, ${route.stops.length} stops`;
  });
  await test('Route validation: same cities / stops out of order / stop after arrival', async () => {
    const base = { code: `BAD-${RUN.slice(-4)}`, distanceKm: 10, durationMinutes: 60 };
    const a = await call('POST', '/admin/routes', { token: T, body: { ...base, fromCity: 'Delhi', toCity: 'delhi' } });
    const b = await call('POST', '/admin/routes', { token: T, body: { ...base, fromCity: 'A', toCity: 'B', stops: [{ name: 'x', offsetMinutes: 30 }, { name: 'y', offsetMinutes: 10 }] } });
    const c = await call('POST', '/admin/routes', { token: T, body: { ...base, fromCity: 'A', toCity: 'B', stops: [{ name: 'x', offsetMinutes: 90 }] } });
    [a, b, c].forEach((x) => expect(x.status === 400, `got ${x.status}`));
    return 'all rejected with 400';
  });

  // ---------- Schedules ----------
  let schedule;
  const travelDate = addDays(todayIST(), 2);
  await test('Create schedule (operator taken from bus)', async () => {
    const r = await call('POST', '/admin/schedules', { token: T, body: { route: route._id, bus: bus._id, departureTime: '20:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 799, operator: customer.user._id.toString() } });
    expectStatus(r, 201);
    schedule = r.body.data.item; ids.schedules.push(schedule._id);
    expect(schedule.operator._id === op._id, 'operator not derived from bus');
    return `${schedule.route.fromCity} → ${schedule.route.toCity} at ${schedule.departureTime}, ₹${schedule.baseFare}`;
  });
  await test('Schedule validation (bad time / empty days)', async () => {
    const r = await call('POST', '/admin/schedules', { token: T, body: { route: route._id, bus: bus._id, departureTime: '25:00', days: [], baseFare: 0 } });
    expectStatus(r, 400); return Object.keys(r.body.details).join(', ');
  });
  await test('Schedule list: arrival time, search by bus reg no, summary insights', async () => {
    expect(schedule.arrivalTime === '01:30' && schedule.arrivalDayOffset === 1, `arrival ${schedule.arrivalTime} +${schedule.arrivalDayOffset}`);
    const reg = bus.regNo.slice(0, 4) + '-' + bus.regNo.slice(4);
    const r = await call('GET', `/admin/schedules?search=${encodeURIComponent(reg)}`, { token: T });
    expectStatus(r, 200);
    expect(r.body.data.items.some((x) => x._id === schedule._id), 'reg-no search missed schedule');
    const byRoute = await call('GET', `/admin/schedules?search=${encodeURIComponent(route.code)}`, { token: T });
    expect(byRoute.body.data.items.some((x) => x._id === schedule._id), 'route-code search missed');
    const none = await call('GET', `/admin/schedules?search=zzz-no-such-${RUN}`, { token: T });
    expect(none.body.data.items.length === 0, 'junk search returned rows');
    const s = r.body.data.summary;
    expect(s.peakHour && typeof s.peakHour.hour === 'number' && s.fare && s.fare.min <= 799 && s.fare.max >= 799, `summary ${JSON.stringify(s)}`);
    return `arrives 01:30 (+1d), peak ${s.peakHour.hour}:00, avg fare ₹${s.fare.avg}`;
  });
  await test('Route list stats + stops aggregation', async () => {
    const r = await call('GET', `/admin/routes?search=${encodeURIComponent(route.code)}`, { token: T });
    expectStatus(r, 200);
    const it = r.body.data.items.find((x) => x._id === route._id);
    expect(it && it.stats.schedules === 1 && it.stats.activeSchedules === 1 && it.stats.buses === 1 && it.stats.minFare === 799, `stats ${JSON.stringify(it?.stats)}`);
    expect(typeof r.body.data.summary.busesOnRoutes === 'number', 'busesOnRoutes missing');
    const st = await call('GET', '/admin/routes/stops?search=Behror', { token: T });
    expectStatus(st, 200);
    const behror = st.body.data.items.find((x) => x.name === 'Behror');
    expect(behror && behror.kind === 'both' && behror.routes.some((x) => String(x.id) === route._id), `stop ${JSON.stringify(behror)}`);
    const drop = await call('GET', '/admin/routes/stops?search=Sindhi%20Camp&kind=boarding', { token: T });
    expectStatus(drop, 200);
    expect(!drop.body.data.items.some((x) => x.name === 'Sindhi Camp'), 'dropping-only stop shown as boarding');
    return `stats ok, Behror kind=${behror.kind}, summary ${JSON.stringify(st.body.data.summary)}`;
  });

  // ---------- Bookings ----------
  const pax = (seatNo, name = 'Rohan Kumar') => ({ name, age: 24, gender: 'male', seatNo });
  const contact = { name: 'Rohan Kumar', phone: '+91 98765 43210', email: 'rohan@example.com' };
  let booking;
  await test('Seat map before booking', async () => {
    const r = await call('GET', `/admin/schedules/${schedule._id}/seats?date=${travelDate}`, { token: T });
    expectStatus(r, 200);
    expect(r.body.data.available === 40 && r.body.data.booked.length === 0, 'seats not free');
    return '40 available';
  });
  await test('Create counter booking (fare from settings)', async () => {
    const r = await call('POST', '/admin/bookings', { token: T, body: {
      scheduleId: schedule._id, travelDate, passengers: [pax('1'), pax('2', 'Priya Singh')], contact,
      boardingPoint: 'dhaula kuan', droppingPoint: 'Sindhi Camp', paymentMethod: 'upi', paymentReference: 'UPI123',
    } });
    expectStatus(r, 201);
    booking = r.body.data.booking; ids.bookings.push(booking._id);
    const seatTotal = 799 * 2;
    const gst = Math.round(seatTotal * settings.gstRate) / 100;
    const total = Math.round((seatTotal + settings.convenienceFee + gst) * 100) / 100;
    expect(booking.fare.total === total, `total ${booking.fare.total} != ${total}`);
    expect(booking.boardingPoint === 'Dhaula Kuan', 'boarding not normalised');
    expect(booking.status === 'confirmed' && booking.paymentStatus === 'paid', 'wrong status');
    expect(/^LB[A-Z2-9]{8}$/.test(booking.bookingNo) && /^[A-Z2-9]{6}$/.test(booking.pnr), 'bad ids');
    expect(booking.payments.length === 1 && booking.payments[0].amount === total, 'payment not recorded');
    return `${booking.bookingNo} / PNR ${booking.pnr}, total ₹${total}`;
  });
  await test('Same seat cannot be booked twice', async () => {
    const r = await call('POST', '/admin/bookings', { token: T, body: { scheduleId: schedule._id, travelDate, passengers: [pax('2')], contact, paymentMethod: 'cash' } });
    expectStatus(r, 409); return r.body.message;
  });
  await test('Concurrent requests for one seat: exactly one wins', async () => {
    const reqs = Array.from({ length: 5 }, () => call('POST', '/admin/bookings', { token: T, body: { scheduleId: schedule._id, travelDate, passengers: [pax('7')], contact, paymentMethod: 'cash' } }));
    const rs = await Promise.all(reqs);
    const wins = rs.filter((x) => x.status === 201);
    wins.forEach((w) => ids.bookings.push(w.body.data.booking._id));
    expect(wins.length === 1, `winners: ${wins.length}, statuses ${rs.map((x) => x.status)}`);
    const seats = await Seat.countDocuments({ schedule: schedule._id, travelDate, seatNo: '7' });
    expect(seats === 1, `seat docs ${seats}`);
    return `statuses ${rs.map((x) => x.status).join(',')}`;
  });
  await test('Booking rules: unknown seat / duplicate seat / too many / bad stop / past date', async () => {
    const bad = async (body) => (await call('POST', '/admin/bookings', { token: T, body: { scheduleId: schedule._id, travelDate, contact, paymentMethod: 'cash', ...body } }));
    const a = await bad({ passengers: [pax('99')] });
    const b = await bad({ passengers: [pax('10'), pax('10')] });
    const c = await bad({ passengers: Array.from({ length: settings.maxSeatsPerBooking + 1 }, (_, i) => pax(String(20 + i))) });
    const d = await bad({ passengers: [pax('11')], boardingPoint: 'Sindhi Camp' });
    const e = await bad({ passengers: [pax('12')], travelDate: addDays(todayIST(), -1) });
    [a, b, c, d, e].forEach((x, i) => expect(x.status === 400, `case ${i + 1} -> ${x.status} ${JSON.stringify(x.body)}`));
    return [a, b, c, d, e].map((x) => x.body.message).join(' | ');
  });
  await test('Wrong weekday rejected', async () => {
    const r1 = await call('PATCH', `/admin/schedules/${schedule._id}`, { token: T, body: { days: [(weekdayOf(travelDate) + 1) % 7] } });
    expectStatus(r1, 200);
    const r = await call('POST', '/admin/bookings', { token: T, body: { scheduleId: schedule._id, travelDate, passengers: [pax('13')], contact, paymentMethod: 'cash' } });
    expectStatus(r, 400);
    await call('PATCH', `/admin/schedules/${schedule._id}`, { token: T, body: { days: [0, 1, 2, 3, 4, 5, 6] } });
    return r.body.message;
  });
  await test('Inactive bus blocks new bookings', async () => {
    await call('PATCH', `/admin/buses/${bus._id}`, { token: T, body: { status: 'maintenance' } });
    const r = await call('POST', '/admin/bookings', { token: T, body: { scheduleId: schedule._id, travelDate, passengers: [pax('14')], contact, paymentMethod: 'cash' } });
    await call('PATCH', `/admin/buses/${bus._id}`, { token: T, body: { status: 'active' } });
    expectStatus(r, 400); return r.body.message;
  });
  await test('Seat count cannot change while upcoming bookings exist', async () => {
    const r = await call('PATCH', `/admin/buses/${bus._id}`, { token: T, body: { totalSeats: 30 } });
    expectStatus(r, 409); return r.body.message;
  });
  await test('List bookings with search + filters', async () => {
    const r = await call('GET', `/admin/bookings?search=${booking.pnr}&status=confirmed`, { token: T });
    expectStatus(r, 200);
    expect(r.body.data.items.length === 1 && r.body.data.items[0]._id === booking._id, 'not found');
    const bad = await call('GET', '/admin/bookings?status=nope', { token: T });
    expectStatus(bad, 400);
    return 'found by PNR; invalid filter -> 400';
  });

  // ---------- Cancellation ----------
  await test('Cancel booking: policy refund, seats freed, refund in ledger', async () => {
    const r = await call('POST', `/admin/bookings/${booking._id}/cancel`, { token: T, body: { reason: 'Customer request' } });
    expectStatus(r, 200);
    const b = r.body.data.booking;
    const expected = Math.round((b.fare.total - b.fare.convenienceFee) * 100) / 100;
    expect(b.status === 'cancelled' && b.cancellation.refundAmount === expected, `refund ${b.cancellation.refundAmount} != ${expected}`);
    expect(b.paymentStatus === 'partially_refunded', `paymentStatus ${b.paymentStatus}`);
    expect(b.payments.some((p) => p.kind === 'refund' && p.amount === expected), 'refund row missing');
    const seats = await Seat.countDocuments({ booking: booking._id });
    expect(seats === 0, 'seats not released');
    return `refunded ₹${expected} (convenience fee kept), seats 1 & 2 free again`;
  });
  await test('Cancelled booking cannot be cancelled again', async () => {
    const r = await call('POST', `/admin/bookings/${booking._id}/cancel`, { token: T, body: { reason: 'again' } });
    expectStatus(r, 400); return r.body.message;
  });
  await test('Freed seat can be booked again', async () => {
    const r = await call('POST', '/admin/bookings', { token: T, body: { scheduleId: schedule._id, travelDate, passengers: [pax('1')], contact, paymentMethod: 'card' } });
    expectStatus(r, 201); ids.bookings.push(r.body.data.booking._id);
    return r.body.data.booking.bookingNo;
  });
  await test('Refund above amount paid rejected', async () => {
    const id = ids.bookings[ids.bookings.length - 1];
    const r = await call('POST', `/admin/bookings/${id}/cancel`, { token: T, body: { reason: 'test', refundAmount: 999999 } });
    expectStatus(r, 400); return r.body.message;
  });

  // ---------- Trip search / reschedule / ledger ----------
  const lastId = () => ids.bookings[ids.bookings.length - 1];
  await test('Trip search by cities + date (seats, pricing, stops)', async () => {
    const r = await call('GET', `/admin/trips?from=delhi&to=JAIPUR&date=${travelDate}`, { token: T });
    expectStatus(r, 200);
    const t = r.body.data.items.find((x) => x.scheduleId === schedule._id);
    const booked = await Seat.countDocuments({ schedule: schedule._id, travelDate });
    expect(t && t.seats.total === 40 && t.seats.booked === booked && t.seats.available === 40 - booked, `trip ${JSON.stringify(t?.seats)}`);
    expect(t.boardingPoints.includes('Behror') && t.droppingPoints.includes('Sindhi Camp') && !t.boardingPoints.includes('Sindhi Camp'), 'stops wrong');
    expect(typeof r.body.data.pricing.gstRate === 'number', 'pricing missing');
    const bad = await call('GET', '/admin/trips?date=2020-01-01', { token: T });
    const bad2 = await call('GET', '/admin/trips?date=tomorrow', { token: T });
    expect(bad.status === 400 && bad2.status === 400, 'bad dates accepted');
    return `${r.body.data.items.length} trip(s), ${t.seats.available} seats free`;
  });
  let schedule2;
  await test('Booking detail has cancel/reschedule quote', async () => {
    const s2 = await call('POST', '/admin/schedules', { token: T, body: { route: route._id, bus: bus._id, departureTime: '22:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 999 } });
    expectStatus(s2, 201); schedule2 = s2.body.data.item; ids.schedules.push(schedule2._id);
    const r = await call('GET', `/admin/bookings/${lastId()}`, { token: T });
    expectStatus(r, 200);
    const a = r.body.data.booking.actions;
    const b = r.body.data.booking;
    expect(a.canCancel && a.canReschedule && a.maxRefund === b.fare.total, `actions ${JSON.stringify(a)}`);
    expect(a.policyRefund === Math.round((b.fare.total - b.fare.convenienceFee) * 100) / 100, `policy ${a.policyRefund}`);
    return `policy refund ₹${a.policyRefund} of ₹${a.maxRefund}`;
  });
  await test('Reschedule to costlier trip on same route: seats moved, difference collected', async () => {
    const before = (await call('GET', `/admin/bookings/${lastId()}`, { token: T })).body.data.booking;
    const r = await call('POST', `/admin/bookings/${lastId()}/reschedule`, { token: T, body: { scheduleId: schedule2._id, travelDate, seats: ['5'], reason: 'Later bus', paymentMethod: 'upi' } });
    expectStatus(r, 200);
    const b = r.body.data.booking;
    const gst = Math.round(999 * settings.gstRate) / 100;
    const total = Math.round((999 + before.fare.convenienceFee + gst) * 100) / 100;
    expect(b.fare.total === total && r.body.data.fareDifference === Math.round((total - before.fare.total) * 100) / 100, `fare ${b.fare.total} diff ${r.body.data.fareDifference}`);
    expect(b.schedule === schedule2._id && b.trip.departureTime === '22:00' && b.seats[0] === '5' && b.passengers[0].seatNo === '5', 'booking not moved');
    expect(b.reschedules.length === 1 && b.reschedules[0].from.seats[0] === '1', 'history missing');
    expect(b.payments.some((p) => p.kind === 'payment' && p.method === 'upi' && p.amount === r.body.data.fareDifference), 'difference not collected');
    expect(b.amounts.net === total, `net ${b.amounts.net}`);
    const oldSeat = await Seat.countDocuments({ schedule: schedule._id, travelDate, seatNo: '1' });
    const newSeat = await Seat.countDocuments({ schedule: schedule2._id, travelDate, seatNo: '5', booking: b._id });
    expect(oldSeat === 0 && newSeat === 1, `seats old=${oldSeat} new=${newSeat}`);
    return `+₹${r.body.data.fareDifference} collected, seat 1@20:00 -> 5@22:00`;
  });
  await test('Reschedule rules: other route / wrong seat count / taken seat / no change', async () => {
    const otherRoute = await call('POST', '/admin/routes', { token: T, body: { code: `JAI-DEL-${RUN.slice(-4)}`, fromCity: 'Jaipur', toCity: 'Delhi', distanceKm: 280, durationMinutes: 330 } });
    expectStatus(otherRoute, 201); ids.routes.push(otherRoute.body.data.item._id);
    const s3 = await call('POST', '/admin/schedules', { token: T, body: { route: otherRoute.body.data.item._id, bus: bus._id, departureTime: '08:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 500 } });
    expectStatus(s3, 201); ids.schedules.push(s3.body.data.item._id);
    const go = (body) => call('POST', `/admin/bookings/${lastId()}/reschedule`, { token: T, body: { travelDate, ...body } });
    const a = await go({ scheduleId: s3.body.data.item._id, seats: ['3'] });
    const b = await go({ scheduleId: schedule._id, seats: ['3', '4'] });
    const c = await go({ scheduleId: schedule._id, seats: ['7'] });
    const d = await go({ scheduleId: schedule2._id, seats: ['5'] });
    expect(a.status === 400 && b.status === 400 && c.status === 409 && d.status === 400, `got ${[a, b, c, d].map((x) => x.status)}`);
    await call('DELETE', `/admin/schedules/${s3.body.data.item._id}`, { token: T });
    return [a, b, c, d].map((x) => x.body.message).join(' | ');
  });
  await test('Reschedule back to cheaper trip refunds the difference', async () => {
    const r = await call('POST', `/admin/bookings/${lastId()}/reschedule`, { token: T, body: { scheduleId: schedule._id, travelDate, seats: ['1'] } });
    expectStatus(r, 200);
    const b = r.body.data.booking;
    expect(r.body.data.fareDifference < 0 && b.payments.some((p) => p.kind === 'refund' && p.amount === -r.body.data.fareDifference), 'refund row missing');
    expect(b.reschedules.length === 2 && b.amounts.net === b.fare.total, `net ${b.amounts.net} vs ${b.fare.total}`);
    return `₹${-r.body.data.fareDifference} refunded, net ₹${b.amounts.net}`;
  });
  await test('Booking views + summary + payments ledger', async () => {
    const v = (view) => call('GET', `/admin/bookings?view=${view}&search=${encodeURIComponent(contact.phone)}&limit=100`, { token: T });
    const [up, can, res] = await Promise.all([v('upcoming'), v('cancelled'), v('rescheduled')]);
    [up, can, res].forEach((x) => expectStatus(x, 200));
    expect(res.body.data.items.some((x) => x._id === lastId()), 'rescheduled view missing booking');
    expect(can.body.data.items.some((x) => x._id === booking._id) && !can.body.data.items.some((x) => x.status !== 'cancelled'), 'cancelled view wrong');
    expect(!up.body.data.items.some((x) => x.status !== 'confirmed'), 'upcoming has cancelled');
    const s = up.body.data.summary;
    expect(['total', 'upcoming', 'completed', 'cancelled', 'rescheduled', 'collected', 'refunded', 'net'].every((k) => typeof s[k] === 'number'), `summary ${JSON.stringify(s)}`);
    const contradictory = await call('GET', '/admin/bookings?view=cancelled&status=confirmed', { token: T });
    expect(contradictory.body.data.items.length === 0, 'contradictory filter returned rows');
    const bad = await call('GET', '/admin/bookings?view=weird', { token: T });
    expectStatus(bad, 400);
    const p = await call('GET', `/admin/payments?kind=refund&search=${booking.pnr}`, { token: T });
    expectStatus(p, 200);
    expect(p.body.data.items.length === 1 && p.body.data.items[0].booking.pnr === booking.pnr && p.body.data.items[0].kind === 'refund', `payments ${p.body.data.items.length}`);
    expect(p.body.data.summary.refunds.count >= 2, 'refund summary');
    return `summary upcoming=${s.upcoming} cancelled=${s.cancelled} rescheduled=${s.rescheduled}, refunds ₹${p.body.data.summary.refunds.amount}`;
  });

  // ---------- Operator stats / summaries / bus meta / bus image ----------
  await test('Operator list includes fleet, routes and 30-day revenue', async () => {
    const r = await call('GET', `/admin/operators?search=${encodeURIComponent(op.name)}`, { token: T });
    expectStatus(r, 200);
    const o = r.body.data.items[0];
    expect(o.stats.buses === 1 && o.stats.routes === 1, `stats ${JSON.stringify(o.stats)}`);
    const net = await Booking.aggregate([{ $match: { operator: new mongoose.Types.ObjectId(op._id) } },
      { $group: { _id: null, net: { $sum: { $subtract: ['$fare.total', { $ifNull: ['$cancellation.refundAmount', 0] }] } } } }]);
    expect(Math.abs(o.stats.revenue30d - net[0].net) < 0.01, `revenue ${o.stats.revenue30d} != ${net[0].net}`);
    const sum = r.body.data.summary;
    expect(sum.total >= 1 && sum.fleet >= 1 && 'pending' in sum, 'summary missing');
    return `buses=${o.stats.buses}, routes=${o.stats.routes}, revenue30d=₹${o.stats.revenue30d}`;
  });
  await test('Bus list summary + type filter', async () => {
    const r = await call('GET', `/admin/buses?type=${encodeURIComponent('AC Seater')}&search=${bus.regNo}`, { token: T });
    expectStatus(r, 200);
    expect(r.body.data.items.length === 1 && r.body.data.summary.total >= 1, 'filter/summary failed');
    const bad = await call('GET', '/admin/buses?type=Rocket', { token: T });
    expectStatus(bad, 400);
    return `summary ${JSON.stringify(r.body.data.summary)}`;
  });
  await test('Bus meta counts types and amenities', async () => {
    const r = await call('GET', '/admin/buses/meta', { token: T });
    expectStatus(r, 200);
    const t = r.body.data.types.find((x) => x.name === 'AC Seater');
    const a = r.body.data.amenities.find((x) => x.name === 'Wi-Fi');
    expect(t.buses >= 1 && a.buses >= 1, 'counts missing');
    return `${r.body.data.types.length} types, ${r.body.data.amenities.length} amenities`;
  });
  await test('Bus image upload / replace / remove (Cloudinary)', async () => {
    const zlib = require('zlib');
    const png = (() => {
      const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
      const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
      const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
      const h = Buffer.alloc(13); h.writeUInt32BE(32, 0); h.writeUInt32BE(32, 4); h[8] = 8; h[9] = 2;
      const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(96, 120)]);
      return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(32).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
    })();
    const up = async () => {
      const form = new FormData();
      form.append('image', new Blob([png], { type: 'image/png' }), 'bus.png');
      const res = await fetch(`${BASE}/admin/buses/${bus._id}/image`, { method: 'POST', headers: { Authorization: `Bearer ${T}` }, body: form });
      return { status: res.status, body: await res.json() };
    };
    const a = await up();
    expectStatus(a, 200);
    expect(/res\.cloudinary\.com\/.+\/lazybus\/buses\//.test(a.body.data.item.imageUrl), `url ${a.body.data.item.imageUrl}`);
    expect(!('imagePublicId' in a.body.data.item), 'public id leaked');
    const first = (await Bus.findById(bus._id).select('+imagePublicId').lean()).imagePublicId;
    const b = await up();
    expectStatus(b, 200);
    const second = (await Bus.findById(bus._id).select('+imagePublicId').lean()).imagePublicId;
    expect(first !== second, 'public id not replaced');
    const del = await call('DELETE', `/admin/buses/${bus._id}/image`, { token: T });
    expectStatus(del, 200);
    expect(del.body.data.item.imageUrl === '', 'image not cleared');
    return 'uploaded, replaced, removed';
  });

  // ---------- Dashboard ----------
  // ---------- Drivers / conductors ----------
  let driver;
  await test('Create driver: licence normalised, bus assigned, weekly departures', async () => {
    const r = await call('POST', '/admin/drivers', { token: T, body: {
      name: 'Ramesh Yadav', phone: `+91 9${RUN.length}${String(Date.now()).slice(-8)}`, operator: op._id, bus: bus._id,
      licenseNo: `up16 2019-${RUN.slice(-6)}`, licenseExpiry: addDays(todayIST(), 10), experienceYears: 8,
    } });
    expectStatus(r, 201);
    driver = r.body.data.item;
    expect(driver.kind === 'driver' && driver.licenseNo === `UP162019${RUN.slice(-6)}`, `licence ${driver.licenseNo}`);
    expect(driver.bus.regNo === bus.regNo && driver.licenseState === 'expiring', `bus/licence ${driver.licenseState}`);
    const active = await Schedule.find({ bus: bus._id, status: 'active' }).lean();
    const perWeek = active.reduce((a, s) => a + s.days.length, 0);
    expect(driver.stats.departuresPerWeek === perWeek, `perWeek ${driver.stats.departuresPerWeek} != ${perWeek}`);
    return `${driver.licenseNo}, ${perWeek} departures/week, licence ${driver.licenseState}`;
  });
  await test('Driver rules: duplicate phone / missing licence / bus of another operator', async () => {
    const dup = await call('POST', '/admin/drivers', { token: T, body: { name: 'Dup', phone: driver.phone, operator: op._id, licenseNo: `DL${RUN}X1`, licenseExpiry: '2030-01-01' } });
    const noLic = await call('POST', '/admin/drivers', { token: T, body: { name: 'No Licence', phone: '+91 9000000001', operator: op._id } });
    const op2 = await call('POST', '/admin/operators', { token: T, body: { name: `Other Travels ${RUN}` } });
    expectStatus(op2, 201); ids.operators.push(op2.body.data.item._id);
    const wrong = await call('POST', '/admin/drivers', { token: T, body: { name: 'Wrong Bus', phone: '+91 9000000002', operator: op2.body.data.item._id, bus: bus._id, licenseNo: `DL${RUN}X2`, licenseExpiry: '2030-01-01' } });
    expect(dup.status === 409 && noLic.status === 400 && wrong.status === 400, `got ${dup.status}/${noLic.status}/${wrong.status}`);
    return [dup, noLic, wrong].map((x) => x.body.message).join(' | ');
  });
  await test('Conductor: same phone as a driver allowed, lists are separate', async () => {
    const c = await call('POST', '/admin/conductors', { token: T, body: { name: 'Suresh Kumar', phone: driver.phone, operator: op._id, bus: bus._id, badgeNo: `bdg ${RUN.slice(-5)}` } });
    expectStatus(c, 201);
    expect(c.body.data.item.kind === 'conductor' && c.body.data.item.badgeNo === `BDG${RUN.slice(-5)}`, 'badge');
    const cl = await call('GET', `/admin/conductors?operator=${op._id}`, { token: T });
    const dl = await call('GET', `/admin/drivers?operator=${op._id}`, { token: T });
    expect(cl.body.data.items.every((x) => x.kind === 'conductor') && dl.body.data.items.every((x) => x.kind === 'driver'), 'kinds mixed');
    expect(cl.body.data.summary.licenseExpiring === undefined, 'conductor summary has licence fields');
    const lic = await call('POST', '/admin/conductors', { token: T, body: { name: 'Extra Hand', phone: '+91 9000000003', operator: op._id, licenseNo: 'ABC123' } });
    expect(lic.status === 201 && !lic.body.data.item.licenseNo, `licence field leaked: ${lic.status} ${JSON.stringify(lic.body).slice(0, 200)}`);
    await call('DELETE', `/admin/conductors/${lic.body.data.item._id}`, { token: T });
    return `conductor ${c.body.data.item.badgeNo}`;
  });
  await test('Driver filters + summary; inactive driver is unassigned; delete', async () => {
    const exp = await call('GET', `/admin/drivers?license=expiring&search=${encodeURIComponent('Ramesh')}`, { token: T });
    expectStatus(exp, 200);
    expect(exp.body.data.items.some((x) => x._id === driver._id), 'expiring filter missed');
    const s = exp.body.data.summary;
    expect(s.licenseExpiring >= 1 && typeof s.unassigned === 'number', `summary ${JSON.stringify(s)}`);
    const bad = await call('GET', '/admin/drivers?license=soon', { token: T });
    expectStatus(bad, 400);
    const off = await call('PATCH', `/admin/drivers/${driver._id}`, { token: T, body: { status: 'inactive' } });
    expectStatus(off, 200);
    expect(off.body.data.item.bus === null, 'inactive driver still on bus');
    const del = await call('DELETE', `/admin/drivers/${driver._id}`, { token: T });
    expectStatus(del, 200);
    return `summary ${JSON.stringify(s)}`;
  });

  await test('Dashboard reflects the new data', async () => {
    const r = await call('GET', '/admin/dashboard?range=week', { token: T });
    expectStatus(r, 200);
    const d = r.body.data;
    const bookingsMade = ids.bookings.length;
    expect(d.kpis.bookings.value - dashBefore.kpis.bookings.value === bookingsMade, `bookings +${d.kpis.bookings.value - dashBefore.kpis.bookings.value} != ${bookingsMade}`);
    const paid = await Payment.aggregate([{ $match: { booking: { $in: ids.bookings.map((x) => new mongoose.Types.ObjectId(x)) } } },
      { $group: { _id: null, net: { $sum: { $cond: [{ $eq: ['$kind', 'refund'] }, { $multiply: ['$amount', -1] }, '$amount'] } } } }]);
    const delta = Math.round((d.kpis.revenue.value - dashBefore.kpis.revenue.value) * 100) / 100;
    expect(Math.abs(delta - Math.round(paid[0].net * 100) / 100) < 0.01, `revenue +${delta} != ${paid[0].net}`);
    expect(d.kpis.buses.value - dashBefore.kpis.buses.value === 1, 'bus count');
    expect(d.kpis.routes.active - dashBefore.kpis.routes.active === ids.routes.length, 'route count');
    expect(d.trend.length === 7 && d.trend[6].date === todayIST(), 'trend shape');
    expect(d.status.refunded - dashBefore.status.refunded === 1, 'refunded status count');
    expect(d.recentBookings.some((b) => ids.bookings.includes(b._id)), 'recent bookings missing');
    expect(d.topRoutes.some((t) => t.routeId === route._id), 'top routes missing');
    return `bookings +${bookingsMade}, revenue +₹${delta}, trend ${d.trend.length} days`;
  });
  await test('Dashboard range validation', async () => {
    const ok = await call('GET', '/admin/dashboard?range=quarter', { token: T });
    expectStatus(ok, 200);
    const bad = await call('GET', '/admin/dashboard?range=decade', { token: T });
    expectStatus(bad, 400);
    return `quarter=${ok.body.data.trend.length} days; bad range -> 400`;
  });

  // ---------- Delete guards ----------
  await test('Delete guards protect linked data', async () => {
    const a = await call('DELETE', `/admin/operators/${op._id}`, { token: T });
    const b = await call('DELETE', `/admin/buses/${bus._id}`, { token: T });
    const c = await call('DELETE', `/admin/routes/${route._id}`, { token: T });
    const d = await call('DELETE', `/admin/schedules/${schedule._id}`, { token: T });
    [a, b, c, d].forEach((x) => expect(x.status === 409, `got ${x.status}`));
    return 'operator/bus/route/schedule -> 409';
  });
  await test('Unused records can be deleted; bad id -> 404', async () => {
    const r = await call('POST', '/admin/operators', { token: T, body: { name: `Temp Op ${RUN}` } });
    const del = await call('DELETE', `/admin/operators/${r.body.data.item._id}`, { token: T });
    expectStatus(del, 200);
    const nf = await call('GET', '/admin/operators/not-an-id', { token: T });
    expectStatus(nf, 404);
    return 'deleted; 404 for bad id';
  });

  server.close();
}

async function cleanup() {
  const bookingIds = ids.bookings.map((x) => new mongoose.Types.ObjectId(x));
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Seat.deleteMany({ schedule: { $in: ids.schedules } });
  await Booking.deleteMany({ $or: [{ _id: { $in: bookingIds } }, { schedule: { $in: ids.schedules } }] });
  await Schedule.deleteMany({ _id: { $in: ids.schedules } });
  await Route.deleteMany({ _id: { $in: ids.routes } });
  await Staff.deleteMany({ operator: { $in: ids.operators } });
  await Bus.deleteMany({ _id: { $in: ids.buses } });
  await Operator.deleteMany({ $or: [{ _id: { $in: ids.operators } }, { name: new RegExp(RUN) }] });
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
