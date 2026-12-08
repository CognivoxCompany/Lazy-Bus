/**
 * Customer app account (Part D): profile summary, personal information, preferences, login activity,
 * saved passengers / addresses and the notifications feed.
 * E2E against the REAL MongoDB; everything created is removed at the end.
 *
 * Run:  npm run test:account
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
const Booking = require('../src/models/Booking');
const Seat = require('../src/models/Seat');
const Payment = require('../src/models/Payment');
const Notification = require('../src/models/Notification');
const SavedPassenger = require('../src/models/SavedPassenger');
const SavedAddress = require('../src/models/SavedAddress');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const ids = {};
let BASE;

async function call(method, url, { body, token, ua } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (ua) headers['User-Agent'] = ua;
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
function expectStatus(r, code) { expect(r.status === code, `expected HTTP ${code}, got ${r.status}: ${JSON.stringify(r.body)}`); }

async function makeUser(tag, role, meta = {}) {
  const u = await User.create({
    firstName: 'Acc', lastName: tag, email: `lazybus.account.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active',
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email', meta);
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await Notification.syncIndexes();
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running account E2E (run ${RUN}) against ${BASE}\n`);

  const T = (await makeUser('admin', 'admin')).token;
  const A = await makeUser('custa', 'customer', { userAgent: 'Dart/3.5 (dart:io) Android', ip: '10.0.0.1' });
  const B = await makeUser('custb', 'customer');
  const as = (who) => ({
    get: (url) => call('GET', url, { token: who.token }),
    post: (url, body) => call('POST', url, { token: who.token, body }),
    patch: (url, body) => call('PATCH', url, { token: who.token, body }),
    del: (url) => call('DELETE', url, { token: who.token }),
  });
  const a = as(A); const b = as(B); const admin = as({ token: T });

  await test('Only customers can use the account APIs', async () => {
    expectStatus(await call('GET', '/customer/profile/summary'), 401);
    expectStatus(await admin.get('/customer/profile/summary'), 403);
    return '401 / 403';
  });

  await test('Personal information: name, mobile, gender, date of birth', async () => {
    const r = await a.patch('/customer/profile', { firstName: ' Prince ', lastName: 'Raj', contactPhone: '98765 43210', gender: 'male', dateOfBirth: '2001-05-14', role: 'admin' });
    expectStatus(r, 200);
    const u = r.body.data.user;
    expect(u.firstName === 'Prince' && u.contactPhone === '+919876543210' && u.gender === 'male' && u.dateOfBirth === '2001-05-14', JSON.stringify(u));
    expect(u.role === 'customer', 'role cannot be changed');
    expectStatus(await a.patch('/customer/profile', { dateOfBirth: addDays(todayIST(), 2) }), 400);
    expectStatus(await a.patch('/customer/profile', { gender: 'robot' }), 400);
    expectStatus(await a.patch('/customer/profile', { contactPhone: 'abc' }), 400);
    expectStatus(await a.patch('/customer/profile', { firstName: '' }), 400);
    const cleared = await a.patch('/customer/profile', { contactPhone: '', gender: '' });
    expectStatus(cleared, 200);
    expect(cleared.body.data.user.contactPhone === null && cleared.body.data.user.gender === null && cleared.body.data.user.firstName === 'Prince', 'cleared fields');
    return 'saved, bad input rejected';
  });

  await test('Preferences: defaults, partial update, validation', async () => {
    const d = await a.get('/customer/preferences');
    expectStatus(d, 200);
    const p = d.body.data.preferences;
    expect(p.language === 'en' && p.theme === 'light' && p.fontSize === 'medium' && p.notifications.sms === true, JSON.stringify(p));
    const u = await a.patch('/customer/preferences', { theme: 'dark', notifications: { sms: false } });
    expectStatus(u, 200);
    const q = u.body.data.preferences;
    expect(q.theme === 'dark' && q.notifications.sms === false && q.notifications.push === true && q.language === 'en', JSON.stringify(q));
    expectStatus(await a.patch('/customer/preferences', { fontSize: 'huge' }), 400);
    expectStatus(await a.patch('/customer/preferences', { notifications: { email: 'yes' } }), 400);
    return 'dark theme, SMS off';
  });

  await test('Saved passengers: add, "me" stays single, edit, limit, owner only', async () => {
    const me = await a.post('/customer/passengers', { name: 'Prince Raj', age: 23, gender: 'male', isSelf: true });
    expectStatus(me, 201);
    const friend = await a.post('/customer/passengers', { name: 'Rohit Kumar', age: 22, gender: 'male' });
    expectStatus(friend, 201);
    expectStatus(await a.post('/customer/passengers', { name: 'X', age: 22, gender: 'male' }), 400);
    expectStatus(await a.post('/customer/passengers', { name: 'Old Man', age: 130, gender: 'male' }), 400);
    const swap = await a.patch(`/customer/passengers/${friend.body.data.passenger._id}`, { isSelf: true, age: 24 });
    expectStatus(swap, 200);
    const list = (await a.get('/customer/passengers')).body.data.passengers;
    expect(list.length === 2 && list[0].name === 'Rohit Kumar' && list[0].age === 24 && list.filter((p) => p.isSelf).length === 1, JSON.stringify(list));
    expectStatus(await b.patch(`/customer/passengers/${friend.body.data.passenger._id}`, { age: 30 }), 404);
    expectStatus(await b.del(`/customer/passengers/${friend.body.data.passenger._id}`), 404);
    expect((await b.get('/customer/passengers')).body.data.passengers.length === 0, 'B sees none');
    await SavedPassenger.insertMany(Array.from({ length: 18 }, (_, i) => ({ user: A.user._id, name: `Extra ${i}`, age: 30, gender: 'female' })));
    expectStatus(await a.post('/customer/passengers', { name: 'One Too Many', age: 30, gender: 'female' }), 400);
    expectStatus(await a.del(`/customer/passengers/${me.body.data.passenger._id}`), 200);
    return '20 max';
  });

  await test('Saved addresses: first is default, default moves, delete promotes next', async () => {
    const home = await a.post('/customer/addresses', { label: 'home', line1: '12 MG Road', city: 'Patna', pincode: '800001' });
    expectStatus(home, 201);
    expect(home.body.data.address.isDefault === true, 'first is default');
    const work = await a.post('/customer/addresses', { label: 'work', line1: 'Tech Park', city: 'Patna', isDefault: true });
    expectStatus(work, 201);
    let list = (await a.get('/customer/addresses')).body.data.addresses;
    expect(list[0]._id === work.body.data.address._id && list.filter((x) => x.isDefault).length === 1, 'default moved');
    expectStatus(await a.patch(`/customer/addresses/${work.body.data.address._id}`, { isDefault: false }), 400);
    expectStatus(await a.post('/customer/addresses', { line1: 'x', city: 'Patna' }), 400);
    expectStatus(await a.post('/customer/addresses', { line1: 'Near station', city: 'Patna', pincode: '12' }), 400);
    expectStatus(await a.del(`/customer/addresses/${work.body.data.address._id}`), 200);
    list = (await a.get('/customer/addresses')).body.data.addresses;
    expect(list.length === 1 && list[0].isDefault === true, 'home became default again');
    return 'one default';
  });

  await test('Login activity: devices listed, other devices logged out, current kept', async () => {
    const second = await issueSession(A.user, 'google', { userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/120.0 Safari/537.36', ip: '10.0.0.2' });
    const third = await issueSession(A.user, 'email', { userAgent: 'Mozilla/5.0 (Macintosh; Mac OS X) Version/17 Safari/605.1', ip: '10.0.0.3' });
    let s = (await a.get('/customer/sessions')).body.data.sessions;
    expect(s.length === 3 && s.filter((x) => x.current).length === 1, `sessions ${s.length}`);
    const cur = s.find((x) => x.current);
    expect(cur.device === 'LazyBus app on Android', cur.device);
    expect(s.some((x) => x.device === 'Chrome on Windows') && s.some((x) => x.device === 'Safari on Mac'), s.map((x) => x.device).join(', '));
    expectStatus(await a.del(`/customer/sessions/${cur._id}`), 400);
    expectStatus(await b.del(`/customer/sessions/${s.find((x) => !x.current)._id}`), 404);
    const one = s.find((x) => x.device === 'Safari on Mac');
    expectStatus(await a.del(`/customer/sessions/${one._id}`), 200);
    expectStatus(await call('GET', '/customer/profile', { token: third.token }), 401);
    const rest = await a.post('/customer/sessions/revoke-others');
    expectStatus(rest, 200);
    expect(rest.body.data.revoked === 1, `revoked ${rest.body.data.revoked}`);
    expectStatus(await call('GET', '/customer/profile', { token: second.token }), 401);
    expectStatus(await a.get('/customer/profile'), 200);
    s = (await a.get('/customer/sessions')).body.data.sessions;
    expect(s.filter((x) => x.status === 'active').length === 1, 'only this device active');
    return 'Safari + Chrome logged out';
  });

  // Trip + a booking for A, so stats, route broadcasts and booking messages can be checked.
  const date = addDays(todayIST(), 4);
  const op = (await admin.post('/admin/operators', { name: `Acc Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await admin.post('/admin/buses', { operator: op._id, name: 'Acc Coach', regNo: `AC ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 20 })).body.data.item; ids.bus = bus._id;
  const route = (await admin.post('/admin/routes', { code: `ACC-${RUN.slice(-5)}`, fromCity: `Afrom${RUN}`, toCity: `Ato${RUN}`, distanceKm: 200, durationMinutes: 240 })).body.data.item; ids.route = route._id;
  const sch = (await admin.post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 800 })).body.data.item; ids.schedule = sch._id;
  const counter = await admin.post('/admin/bookings', {
    scheduleId: sch._id, travelDate: date, paymentMethod: 'cash', contact: { name: 'Prince Raj', phone: '9876543210' },
    passengers: [{ name: 'Prince Raj', age: 23, gender: 'male', seatNo: '3' }],
  });
  const bookingId = counter.body?.data?.item?._id || counter.body?.data?.booking?._id;
  if (bookingId) await Booking.updateOne({ _id: bookingId }, { $set: { user: A.user._id } });

  await test('Profile summary: booking stats, saved counts, unread', async () => {
    expect(bookingId, `counter booking failed: ${JSON.stringify(counter.body)}`);
    const r = await a.get('/customer/profile/summary');
    expectStatus(r, 200);
    const d = r.body.data;
    expect(d.bookings.all === 1 && d.bookings.upcoming === 1 && d.bookings.completed === 0 && d.bookings.cancelled === 0, JSON.stringify(d.bookings));
    expect(d.savedPassengers === 19 && d.savedAddresses === 1 && d.preferences.theme === 'dark' && d.user.firstName === 'Prince', JSON.stringify({ ...d, user: undefined }));
    const e = (await b.get('/customer/profile/summary')).body.data;
    expect(e.bookings.all === 0 && e.savedPassengers === 0, 'B empty');
    return `₹${d.bookings.totalSpent} spent`;
  });

  await test('Notifications: broadcasts by audience, own booking messages, tabs, mark read', async () => {
    const all = await admin.post('/admin/notifications/broadcast', { title: `Monsoon sale ${RUN}`, message: 'Flat 15% off this week.', type: 'offer' });
    expectStatus(all, 201);
    const forRoute = await admin.post('/admin/notifications/broadcast', { title: `Route update ${RUN}`, message: 'Bus leaves 15 minutes early.', type: 'service_update', audience: 'route', route: route._id });
    expectStatus(forRoute, 201);
    const cancel = await admin.post(`/admin/bookings/${bookingId}/cancel`, { reason: 'Bus breakdown' });
    expectStatus(cancel, 200);

    const mine = (n) => n.title.includes(RUN) || n.message.includes(RUN) || n.bookingId === bookingId;
    const fa = (await a.get('/customer/notifications?limit=50')).body.data;
    const ownA = fa.items.filter(mine);
    expect(ownA.length === 3, `A sees ${ownA.map((n) => n.title).join(' | ')}`);
    const msg = ownA.find((n) => n.tab === 'booking');
    expect(msg && msg.type === 'booking_cancelled' && msg.read === false, 'cancel message');
    const fb = (await b.get('/customer/notifications?limit=50')).body.data;
    const ownB = fb.items.filter(mine);
    expect(ownB.length === 1 && ownB[0].tab === 'offer', `B sees ${ownB.map((n) => n.title).join(' | ')}`);

    const tab = (await a.get('/customer/notifications?tab=booking')).body.data;
    expect(tab.items.every((n) => n.tab === 'booking') && tab.counts.booking >= 1 && tab.counts.all >= 3, JSON.stringify(tab.counts));
    expectStatus(await a.get('/customer/notifications?tab=spam'), 400);

    const before = fa.unread;
    expectStatus(await a.post('/customer/notifications/read', { ids: [msg._id] }), 200);
    const after = (await a.get('/customer/notifications')).body.data.unread;
    expect(after === before - 1, `unread ${before} -> ${after}`);
    // B marking A's private message does nothing.
    expect((await b.post('/customer/notifications/read', { ids: [msg._id] })).body.data.updated === 0, 'B cannot touch A message');
    expectStatus(await a.post('/customer/notifications/read', {}), 400);
    expectStatus(await a.post('/customer/notifications/read', { all: true }), 200);
    expect((await a.get('/customer/notifications')).body.data.unread === 0, 'all read');
    expect((await b.get('/customer/notifications')).body.data.items.find((n) => n.title.includes(RUN)).read === false, 'read is per customer');

    const adminList = (await admin.get('/admin/notifications?limit=100')).body.data.items;
    expect(!adminList.some((n) => n.kind === 'customer'), 'customer messages stay out of the admin list');
    return `A ${ownA.length}, B ${ownB.length}`;
  });

  await test('Delete account: blocked with an upcoming trip', async () => {
    // A's trip was cancelled above; make it a confirmed upcoming trip again for this check.
    await Booking.updateOne({ _id: bookingId }, { $set: { status: 'confirmed' } });
    const r = await a.post('/customer/account/delete', { confirm: 'DELETE' });
    await Booking.updateOne({ _id: bookingId }, { $set: { status: 'cancelled' } });
    expectStatus(r, 409);
    expect(/upcoming trip/.test(r.body.message), r.body.message);
    expect((await User.findById(A.user._id)).status === 'active', 'A untouched');
    return r.body.message;
  });

  await test('Delete account: removes personal data and logs out everywhere', async () => {
    expectStatus(await b.post('/customer/account/delete', {}), 400); // must type DELETE
    await b.post('/customer/passengers', { name: 'Del Me', age: 30, gender: 'male' });
    const r = await b.post('/customer/account/delete', { confirm: 'DELETE' });
    expectStatus(r, 200);
    const u = await User.findById(B.user._id).lean();
    expect(u.status === 'deleted' && !u.email && !u.phone && !u.firebaseUid && u.firstName === 'Deleted', JSON.stringify(u));
    expect(!(await SavedPassenger.exists({ user: B.user._id })), 'saved passengers removed');
    expect(!(await Session.exists({ user: B.user._id, revokedAt: null })), 'all sessions revoked');
    expectStatus(await b.get('/customer/profile'), 401);
    // Admin cannot set a customer to 'deleted'.
    expectStatus(await admin.patch(`/admin/users/${A.user._id}/status`, { status: 'deleted' }), 400);
    return 'anonymised, sessions revoked';
  });

  server.close();
}

async function cleanup() {
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Notification.deleteMany({ $or: [{ booking: { $in: bookingIds } }, { title: new RegExp(RUN) }, { user: { $in: userIds } }] });
  await Seat.deleteMany({ schedule: ids.schedule });
  await Booking.deleteMany({ _id: { $in: bookingIds } });
  await Schedule.deleteMany({ _id: ids.schedule });
  await Route.deleteMany({ _id: ids.route });
  await Bus.deleteMany({ _id: ids.bus });
  await Operator.deleteMany({ _id: ids.op });
  await SavedPassenger.deleteMany({ user: { $in: userIds } });
  await SavedAddress.deleteMany({ user: { $in: userIds } });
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
