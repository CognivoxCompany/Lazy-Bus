/**
 * Admin users + payments ledger E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end.
 *
 * Run:  npm run test:users
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const bookingIds = [];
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
    firstName: 'Usr', lastName: tag, email: `lazybus.users.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active', ...extra,
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await Promise.all([Booking, Payment, User, Session].map((M) => M.syncIndexes()));
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running admin users E2E (run ${RUN}) against ${BASE}\n`);

  const admin = await makeUser('admin', 'admin');
  const admin2 = await makeUser('admintwo', 'admin');
  const phone = `+9170${String(Date.now()).slice(-8)}`;
  const customer = await makeUser('cust', 'customer', { phone, isPhoneVerified: true, firstName: 'Kavya' });
  const T = admin.token;

  // A counter booking whose contact phone is the customer's verified phone.
  const fake = () => new mongoose.Types.ObjectId();
  const bk = await Booking.create({
    bookingNo: `LBT${RUN}`.slice(0, 10), pnr: `T${RUN}`.slice(0, 6), contact: { name: 'Kavya', phone },
    schedule: fake(), route: fake(), bus: fake(), operator: fake(),
    trip: { fromCity: 'Delhi', toCity: 'Agra', operatorName: 'X', busName: 'Y', busRegNo: 'Z', busType: 'AC Seater', departureTime: '10:00', durationMinutes: 240 },
    travelDate: addDays(todayIST(), 3), departureAt: new Date(Date.now() + 3 * 86400000),
    passengers: [{ name: 'Kavya', age: 25, gender: 'female', seatNo: '1' }], seats: ['1'],
    fare: { seatFare: 500, seatTotal: 500, convenienceFee: 30, gstRate: 5, gst: 25, total: 555 },
    paymentMethod: 'upi', channel: 'counter', createdBy: admin.user._id,
  });
  bookingIds.push(bk._id);
  await Payment.create([
    { booking: bk._id, kind: 'payment', amount: 555, method: 'upi', reference: `REF${RUN}` },
    { booking: bk._id, kind: 'refund', amount: 55, method: 'upi' },
  ]);

  await test('Customer cannot reach /admin/users', async () => {
    const r = await call('GET', '/admin/users', { token: customer.token });
    expectStatus(r, 403); return '403';
  });
  await test('List users: search by email, booking + spend stats, summary', async () => {
    const r = await call('GET', `/admin/users?search=${encodeURIComponent(customer.user.email)}`, { token: T });
    expectStatus(r, 200);
    const u = r.body.data.items[0];
    expect(r.body.data.items.length === 1 && u._id === String(customer.user._id), 'customer not found');
    expect(u.stats.bookings === 1 && u.stats.spent === 500, `stats ${JSON.stringify(u.stats)}`);
    expect(u.firebaseUid === undefined && u.profileImagePublicId === undefined, 'private fields leaked');
    const s = r.body.data.summary;
    expect(['total', 'customers', 'admins', 'active', 'blocked', 'new30d'].every((k) => typeof s[k] === 'number') && s.admins >= 2, `summary ${JSON.stringify(s)}`);
    return `bookings=${u.stats.bookings}, spent ₹${u.stats.spent}`;
  });
  await test('Full-name search + role filter', async () => {
    const r = await call('GET', `/admin/users?search=${encodeURIComponent(`Kavya cust`)}`, { token: T });
    expect(r.body.data.items.some((x) => x._id === String(customer.user._id)), 'full name search failed');
    const a = await call('GET', `/admin/users?role=admin&search=${RUN.toLowerCase()}`, { token: T });
    expect(a.body.data.items.length === 2 && a.body.data.items.every((x) => x.role === 'admin'), `admins ${a.body.data.items.length}`);
    const bad = await call('GET', '/admin/users?role=king', { token: T });
    expectStatus(bad, 400);
    return 'ok';
  });
  await test('User detail: recent bookings + active sessions', async () => {
    const r = await call('GET', `/admin/users/${customer.user._id}`, { token: T });
    expectStatus(r, 200);
    const u = r.body.data.user;
    expect(u.recentBookings.length === 1 && u.recentBookings[0].bookingNo === bk.bookingNo, 'recent bookings');
    expect(u.stats.activeSessions === 1, `sessions ${u.stats.activeSessions}`);
    const nf = await call('GET', '/admin/users/nope', { token: T });
    expectStatus(nf, 404);
    return `${u.recentBookings.length} booking, ${u.stats.activeSessions} session`;
  });
  await test('Block customer signs them out; unblock restores access', async () => {
    const before = await call('GET', '/auth/me', { token: customer.token });
    expectStatus(before, 200);
    const b = await call('PATCH', `/admin/users/${customer.user._id}/status`, { token: T, body: { status: 'blocked' } });
    expectStatus(b, 200);
    expect(b.body.data.user.status === 'blocked' && b.body.data.user.stats.activeSessions === 0, 'not blocked');
    const after = await call('GET', '/auth/me', { token: customer.token });
    expect(after.status === 401 || after.status === 403, `still in: ${after.status}`);
    const u = await call('PATCH', `/admin/users/${customer.user._id}/status`, { token: T, body: { status: 'active' } });
    expectStatus(u, 200);
    return `me after block -> ${after.status}`;
  });
  await test('Guards: own status / bad status value', async () => {
    const self = await call('PATCH', `/admin/users/${admin.user._id}/status`, { token: T, body: { status: 'blocked' } });
    expectStatus(self, 400);
    const bad = await call('PATCH', `/admin/users/${customer.user._id}/status`, { token: T, body: { status: 'deleted' } });
    expectStatus(bad, 400);
    const other = await call('PATCH', `/admin/users/${admin2.user._id}/status`, { token: T, body: { status: 'blocked' } });
    expectStatus(other, 200);
    return self.body.message;
  });
  await test('Payments ledger: date range, search by reference, method breakdown', async () => {
    const day = todayIST();
    const r = await call('GET', `/admin/payments?from=${day}&to=${day}&search=REF${RUN}`, { token: T });
    expectStatus(r, 200);
    expect(r.body.data.items.length === 1 && r.body.data.items[0].amount === 555, `items ${r.body.data.items.length}`);
    expect(Array.isArray(r.body.data.summary.byMethod) && r.body.data.summary.byMethod.some((m) => m.method === 'upi'), 'byMethod');
    const old = await call('GET', `/admin/payments?to=2020-01-01&search=REF${RUN}`, { token: T });
    expect(old.body.data.items.length === 0, 'date filter ignored');
    const bad = await call('GET', '/admin/payments?from=yesterday', { token: T });
    expectStatus(bad, 400);
    return `byMethod ${JSON.stringify(r.body.data.summary.byMethod.slice(0, 3))}`;
  });

  server.close();
}

async function cleanup() {
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Booking.deleteMany({ _id: { $in: bookingIds } });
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
