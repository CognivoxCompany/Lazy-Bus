/**
 * Notifications: booking alerts, read state per admin, broadcasts, topbar search E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end.
 *
 * Run:  npm run test:notifications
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
const Notification = require('../src/models/Notification');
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
    firstName: 'Notif', lastName: tag, email: `lazybus.notif.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active', ...extra,
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await Promise.all([Notification, Coupon, FareRule, PriceLog, Schedule, Seat, Booking, Payment, User, Session].map((M) => M.syncIndexes()));
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running notifications E2E (run ${RUN}) against ${BASE}\n`);

  const settings = await getSettingsDoc();
  const admin = await makeUser('admin', 'admin');
  const T = admin.token;
  const date = addDays(todayIST(), 3);
  const wd = weekdayOf(date);
  const post = (url, body) => call('POST', url, { token: T, body });

  // Fixture: operator → 10-seat bus → route → daily schedule at ₹799
  const op = (await post('/admin/operators', { name: `Notif Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await post('/admin/buses', { operator: op._id, name: 'Price Coach', regNo: `NT ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 10 })).body.data.item; ids.bus = bus._id;
  const route = (await post('/admin/routes', { code: `NTF-${RUN.slice(-5)}`, fromCity: `Ncity${RUN}`, toCity: `Mcity${RUN}`, distanceKm: 100, durationMinutes: 120 })).body.data.item; ids.route = route._id;
  const sch = (await post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '23:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 799 })).body.data.item; ids.schedule = sch._id;

  const trip = async () => {
    const r = await call('GET', `/admin/trips?route=${route._id}&date=${date}`, { token: T });
    expectStatus(r, 200);
    return r.body.data.items.find((t) => t.scheduleId === sch._id);
  };



  const admin2 = await makeUser('admin2', 'admin');
  const T2 = admin2.token;
  const get = (url, token = T) => call('GET', url, { token });
  const seats = (await get(`/admin/schedules/${sch._id}/seats?date=${date}`)).body.data.seatNumbers;
  const phone = `98${String(Date.now()).slice(-8)}`;
  let booking;
  const mine = async (token, extra = '') => (await get(`/admin/notifications?kind=alert&search=${RUN}${extra}`, token)).body.data;
  const unreadOf = async (token) => (await get('/admin/notifications?limit=1', token)).body.data.summary.unread;

  await test('New booking creates an alert: unread for other admins, read for the one who booked', async () => {
    const u2Before = await unreadOf(T2);
    const r = await post('/admin/bookings', {
      scheduleId: sch._id, travelDate: date, paymentMethod: 'cash',
      contact: { name: `Notif Rider ${RUN}`, phone },
      passengers: [{ name: 'Rider One', age: 25, gender: 'male', seatNo: seats[0] }],
    });
    expectStatus(r, 201); booking = r.body.data.booking;
    const a1 = (await mine(T)).items.find((n) => String(n.booking) === booking._id && n.type === 'booking_new');
    const a2 = (await mine(T2)).items.find((n) => String(n.booking) === booking._id && n.type === 'booking_new');
    expect(a1 && a1.read === true, `creator sees read ${JSON.stringify(a1)}`);
    expect(a2 && a2.read === false && a2.link === `/admin/bookings?id=${booking._id}`, `other admin unread ${JSON.stringify(a2)}`);
    expect(!('readBy' in a2), 'readBy list not exposed');
    expect((await unreadOf(T2)) === u2Before + 1, 'unread count +1');
    return a2.title;
  });

  await test('Reschedule and cancel create alerts too', async () => {
    const rs = await post(`/admin/bookings/${booking._id}/reschedule`, { scheduleId: sch._id, travelDate: date, seats: [seats[1]] });
    expectStatus(rs, 200);
    const c = await post(`/admin/bookings/${booking._id}/cancel`, { reason: 'Plan changed' });
    expectStatus(c, 200);
    const types = (await mine(T2)).items.filter((n) => String(n.booking) === booking._id).map((n) => n.type).sort();
    expect(types.join() === 'booking_cancelled,booking_new,booking_rescheduled', `types ${types}`);
    return types.join(', ');
  });

  await test('Mark one read, then mark all read (per admin only)', async () => {
    const items = (await mine(T2)).items.filter((n) => String(n.booking) === booking._id);
    const one = await post('/admin/notifications/read', { ids: [items[0]._id] });
    expectStatus(one, 200);
    let after = (await mine(T)).items;
    // admin 1 marking does not change admin 2
    expect((await mine(T2, '&unread=1')).items.length === 3, 'admin2 still has 3 unread');
    const all = await call('POST', '/admin/notifications/read', { token: T2, body: { all: true } });
    expectStatus(all, 200);
    expect((await unreadOf(T2)) === 0, 'admin2 unread 0');
    const bad = await call('POST', '/admin/notifications/read', { token: T2, body: { ids: [] } });
    expect(bad.status === 400, `empty ids -> ${bad.status}`);
    after = after.length;
    return `marked ${all.body.data.updated} for admin2`;
  });

  let bc;
  await test('Broadcast: validation, route audience counts upcoming travellers', async () => {
    const rs = await Promise.all([
      post('/admin/notifications/broadcast', { title: 'Hi', message: 'Short' }),
      post('/admin/notifications/broadcast', { title: 'Route news', message: 'Something long enough', audience: 'route' }),
      post('/admin/notifications/broadcast', { title: 'Route news', message: 'Something long enough', audience: 'route', route: '0123456789abcdef01234567' }),
    ]);
    rs.forEach((x, i) => expect(x.status === 400, `case ${i + 1} -> ${x.status}`));
    const keep = await post('/admin/bookings', {
      scheduleId: sch._id, travelDate: date, paymentMethod: 'upi', contact: { name: 'Second Rider', phone: `97${String(Date.now()).slice(-8)}` },
      passengers: [{ name: 'Rider Two', age: 40, gender: 'female', seatNo: seats[2] }],
    });
    expectStatus(keep, 201);
    const cnt = await get(`/admin/notifications/audience?audience=route&route=${ids.route}`);
    expect(cnt.body.data.recipients === 1, `audience ${cnt.body.data.recipients} (cancelled rider left out)`);
    const r = await post('/admin/notifications/broadcast', { title: `Delay notice ${RUN}`, message: 'Bus will leave 30 minutes late tonight.', type: 'service_update', audience: 'route', route: ids.route });
    expectStatus(r, 201); bc = r.body.data.item;
    expect(bc.kind === 'broadcast' && bc.recipients === 1 && bc.audience.route.code && bc.read === true, `item ${JSON.stringify(bc)}`);
    const listed = (await get(`/admin/notifications?kind=broadcast&search=${RUN}`)).body.data.items;
    expect(listed.length === 1, `broadcast list ${listed.length}`);
    return r.body.message;
  });

  await test('Topbar search finds booking (PNR, phone), bus, route; short query returns nothing', async () => {
    const s = async (q) => (await get(`/admin/search?q=${encodeURIComponent(q)}`)).body.data.results;
    const byPnr = await s(booking.pnr);
    expect(byPnr.some((x) => x.type === 'Booking' && x.id === booking._id && x.path.includes(booking._id)), 'pnr hit');
    const byPhone = await s(phone.slice(-6));
    expect(byPhone.some((x) => x.id === booking._id), 'phone hit');
    const byBus = await s(`NT ${RUN.slice(-6)}`);
    expect(byBus.some((x) => x.type === 'Bus'), 'bus hit');
    const byRoute = await s(`NTF-${RUN.slice(-5)}`);
    expect(byRoute.some((x) => x.type === 'Route'), 'route hit');
    expect((await s('a')).length === 0, 'short query');
    const weird = await s('.*(');
    expect(Array.isArray(weird), 'regex chars are safe');
    return `${byPnr.length + byBus.length + byRoute.length} hits`;
  });

  await test('Delete a notification', async () => {
    const d = await call('DELETE', `/admin/notifications/${bc._id}`, { token: T });
    expectStatus(d, 200);
    const again = await call('DELETE', `/admin/notifications/${bc._id}`, { token: T });
    expect(again.status === 404, `again -> ${again.status}`);
    return 'deleted';
  });

  server.close();
}

async function cleanup() {
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  await Notification.deleteMany({ $or: [{ booking: { $in: bookingIds } }, { title: new RegExp(RUN) }, { createdBy: { $in: userIds } }] });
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
