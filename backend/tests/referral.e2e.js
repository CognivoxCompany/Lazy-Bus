/**
 * Refer & Earn admin: programme settings (flat / percent, on/off, limits), admin-made codes, cancel.
 * E2E against the REAL MongoDB; everything created is removed at the end.
 *
 * Run:  npm run test:referral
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
const Feedback = require('../src/models/Feedback');
const Rating = require('../src/models/Rating');
const Referral = require('../src/models/Referral');
const ReferralCode = require('../src/models/ReferralCode');
const Setting = require('../src/models/Setting');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const ids = {};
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
function expectStatus(r, code) { expect(r.status === code, `expected HTTP ${code}, got ${r.status}: ${JSON.stringify(r.body)}`); }

async function makeUser(tag, role, first = 'Eng') {
  const u = await User.create({
    firstName: first, lastName: tag, email: `lazybus.refer.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active',
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  const as = {
    get: (url) => call('GET', url, { token }),
    post: (url, body) => call('POST', url, { token, body }),
    patch: (url, body) => call('PATCH', url, { token, body }),
  };
  return { user: u, token, ...as };
}


let savedProgram;

async function main() {
  await connectDB(mongoose);
  await Promise.all([Referral.syncIndexes(), ReferralCode.syncIndexes(), User.syncIndexes()]);
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running referral admin E2E (run ${RUN}) against ${BASE}\n`);
  savedProgram = (await Setting.findOne({ key: 'platform' }).lean())?.referral;

  const admin = await makeUser('admin', 'admin');
  const date = addDays(todayIST(), 4);
  const op = (await admin.post('/admin/operators', { name: `Ref Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await admin.post('/admin/buses', { operator: op._id, name: 'Ref Coach', regNo: `RF ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 20 })).body.data.item; ids.bus = bus._id;
  const route = (await admin.post('/admin/routes', { code: `REF-${RUN.slice(-5)}`, fromCity: `Rfrom${RUN}`, toCity: `Rto${RUN}`, distanceKm: 200, durationMinutes: 240 })).body.data.item; ids.route = route._id;
  const sch = (await admin.post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 1000 })).body.data.item; ids.schedule = sch._id;
  let seat = 0;
  const travel = async (who) => {
    seat += 1;
    const r = await admin.post('/admin/bookings', {
      scheduleId: sch._id, travelDate: date, paymentMethod: 'cash', contact: { name: who.user.firstName, phone: '9876543210' },
      passengers: [{ name: `${who.user.firstName} Test`, age: 25, gender: 'male', seatNo: String(seat) }],
    });
    const id = r.body?.data?.item?._id || r.body?.data?.booking?._id;
    if (!id) throw new Error(`counter booking failed: ${JSON.stringify(r.body)}`);
    await Booking.updateOne({ _id: id }, { $set: { user: who.user._id, travelDate: addDays(todayIST(), -2), departureAt: new Date(Date.now() - 2 * 86400 * 1000) } });
    return (await Booking.findById(id).lean()).fare.total;
  };

  await test('Settings: customer cannot read admin referral endpoints; admin reads defaults + stats', async () => {
    const c = await makeUser('peek', 'customer', 'Peek');
    expectStatus(await c.get('/admin/referral-program'), 403);
    const r = await admin.get('/admin/referral-program');
    expectStatus(r, 200);
    expect(r.body.data.program.referrerReward && typeof r.body.data.stats.total === 'number', JSON.stringify(r.body.data));
    return JSON.stringify(r.body.data.stats);
  });

  await test('Settings: bad values rejected', async () => {
    expectStatus(await call('PUT', '/admin/referral-program', { token: admin.token, body: { referrerReward: { type: 'percent', value: 150 } } }), 400);
    expectStatus(await call('PUT', '/admin/referral-program', { token: admin.token, body: { joinWindowDays: 0 } }), 400);
    expectStatus(await call('PUT', '/admin/referral-program', { token: admin.token, body: { friendReward: { type: 'cash', value: 5 } } }), 400);
    return '3 × 400';
  });

  await test('Flat ₹20 for sharer, 10% (max ₹50) for friend: paid from the trip fare', async () => {
    const r = await call('PUT', '/admin/referral-program', { token: admin.token, body: {
      enabled: true, referrerReward: { type: 'flat', value: 20 }, friendReward: { type: 'percent', value: 10, maxAmount: 50 }, minTripAmount: 0, maxRewardsPerReferrer: 0,
    } });
    expectStatus(r, 200);
    const S = await makeUser('sharer', 'customer', 'Sonu');
    const F = await makeUser('friend', 'customer', 'Firoz');
    const s = (await S.get('/customer/referral')).body.data;
    expect(s.reward.youText === '₹20' && /10% of the first trip \(up to ₹50\)/.test(s.reward.friendText), JSON.stringify(s.reward));
    expectStatus(await F.post('/customer/referral/apply', { code: s.code }), 200);
    // Admin changes rules afterwards: this referral keeps what was promised.
    await call('PUT', '/admin/referral-program', { token: admin.token, body: { referrerReward: { type: 'flat', value: 500 } } });
    const fare = await travel(F);
    const sAfter = (await S.get('/customer/referral')).body.data;
    const fAfter = (await F.get('/customer/referral')).body.data;
    const want = Math.min(Math.round(fare * 0.1), 50);
    expect(sAfter.stats.totalEarned === 20, `sharer ${sAfter.stats.totalEarned}`);
    expect(fAfter.stats.totalEarned === want, `friend ${fAfter.stats.totalEarned} want ${want}`);
    return `fare ₹${fare}: sharer ₹20, friend ₹${want}`;
  });

  await test('Admin code: create, friend uses it, only friend rewarded, usage limit', async () => {
    const code = `PART${RUN.slice(-6)}`;
    const bad = await admin.post('/admin/referral-codes', { code, name: 'Partner', friendReward: { type: 'percent', value: 120 } });
    expectStatus(bad, 400);
    const c = await admin.post('/admin/referral-codes', { code: code.toLowerCase(), name: 'Partner Rahul', friendReward: { type: 'flat', value: 75 }, usageLimit: 1 });
    expectStatus(c, 201);
    ids.code = c.body.data.item._id;
    expect(c.body.data.item.code === code && c.body.data.item.state === 'live', JSON.stringify(c.body.data.item));
    expectStatus(await admin.post('/admin/referral-codes', { code, name: 'Dup', friendReward: { type: 'flat', value: 5 } }), 409);
    const N = await makeUser('newbie', 'customer', 'Neha');
    const M = await makeUser('second', 'customer', 'Mona');
    expectStatus(await N.post('/customer/referral/apply', { code }), 200);
    const used = await M.post('/customer/referral/apply', { code });
    expectStatus(used, 400);
    expect(/limit/.test(used.body.message), used.body.message);
    await travel(N);
    const n = (await N.get('/customer/referral')).body.data;
    expect(n.stats.totalEarned === 75 && n.referredBy.code === code, JSON.stringify(n.stats));
    const list = (await admin.get(`/admin/referral-codes?search=${code}`)).body.data.items[0];
    expect(list.usedCount === 1 && list.state === 'used_up' && list.stats.given === 75, JSON.stringify(list));
    expectStatus(await call('DELETE', `/admin/referral-codes/${ids.code}`, { token: admin.token }), 400); // used → cannot delete
    expectStatus(await admin.patch(`/admin/referral-codes/${ids.code}`, { status: 'inactive' }), 200);
    return `${code}: Neha ₹75, Mona refused`;
  });

  await test('Inactive admin code refused; customer code cannot clash', async () => {
    const X = await makeUser('late', 'customer', 'Xavi');
    const code = (await ReferralCode.findById(ids.code).lean()).code;
    const r = await X.post('/customer/referral/apply', { code });
    expectStatus(r, 400);
    const someone = await User.findOne({ _id: { $in: userIds }, referralCode: { $exists: true } }).lean();
    expectStatus(await admin.post('/admin/referral-codes', { code: someone.referralCode, name: 'Clash', friendReward: { type: 'flat', value: 5 } }), 409);
    return r.body.message;
  });

  await test('Referrals list + cancel a pending one', async () => {
    const S = await makeUser('s2', 'customer', 'Sara');
    const F = await makeUser('f2', 'customer', 'Faiz');
    const code = (await S.get('/customer/referral')).body.data.code;
    expectStatus(await F.post('/customer/referral/apply', { code }), 200);
    const list = (await admin.get('/admin/referrals?status=pending&search=Faiz')).body.data;
    const row = list.items.find((x) => String(x.referee._id) === String(F.user._id));
    expect(row && row.referrer.firstName === 'Sara', JSON.stringify(list.items[0]));
    expectStatus(await admin.post(`/admin/referrals/${row._id}/cancel`, { reason: 'x' }), 400);
    expectStatus(await admin.post(`/admin/referrals/${row._id}/cancel`, { reason: 'Same device as referrer' }), 200);
    expectStatus(await admin.post(`/admin/referrals/${row._id}/cancel`, { reason: 'Again please' }), 400);
    await travel(F);
    const s = (await S.get('/customer/referral')).body.data;
    expect(s.stats.invited === 0 && s.stats.totalEarned === 0, JSON.stringify(s.stats));
    return 'cancelled, no reward';
  });

  await test('Limit per sharer: after the limit the friend still gets their reward, sharer does not', async () => {
    await call('PUT', '/admin/referral-program', { token: admin.token, body: { referrerReward: { type: 'flat', value: 20 }, friendReward: { type: 'flat', value: 30 }, maxRewardsPerReferrer: 1 } });
    const S = await makeUser('s3', 'customer', 'Sid');
    const code = (await S.get('/customer/referral')).body.data.code;
    const F1 = await makeUser('f3', 'customer', 'Fay');
    const F2 = await makeUser('f4', 'customer', 'Fin');
    expectStatus(await F1.post('/customer/referral/apply', { code }), 200);
    expectStatus(await F2.post('/customer/referral/apply', { code }), 200);
    await travel(F1); await travel(F2);
    const s = (await S.get('/customer/referral')).body.data;
    const f2 = (await F2.get('/customer/referral')).body.data;
    expect(s.stats.totalEarned === 20 && f2.stats.totalEarned === 30, `sharer ${s.stats.totalEarned}, friend2 ${f2.stats.totalEarned}`);
    return 'sharer ₹20 once, friends ₹30 each';
  });

  await test('Minimum fare: a cheaper first trip does not count', async () => {
    await call('PUT', '/admin/referral-program', { token: admin.token, body: { minTripAmount: 99999, maxRewardsPerReferrer: 0 } });
    const S = await makeUser('s5', 'customer', 'Sam');
    const F = await makeUser('f5', 'customer', 'Fiza');
    const code = (await S.get('/customer/referral')).body.data.code;
    expectStatus(await F.post('/customer/referral/apply', { code }), 200);
    await travel(F);
    const s = (await S.get('/customer/referral')).body.data;
    expect(s.stats.totalEarned === 0 && s.minTripAmount === 99999, JSON.stringify(s.stats));
    return 'still pending';
  });

  await test('Switch off: app hides it, codes refused; public settings say so', async () => {
    expectStatus(await call('PUT', '/admin/referral-program', { token: admin.token, body: { enabled: false } }), 200);
    const pub = (await call('GET', '/settings/public')).body.data;
    expect((pub.settings || pub).referralEnabled === false, JSON.stringify(pub));
    const S = await makeUser('s6', 'customer', 'Tara');
    const F = await makeUser('f6', 'customer', 'Uma');
    const s = (await S.get('/customer/referral')).body.data;
    expect(s.enabled === false && s.canApplyCode === false, JSON.stringify(s));
    const r = await F.post('/customer/referral/apply', { code: s.code });
    expectStatus(r, 400);
    expectStatus(await call('PUT', '/admin/referral-program', { token: admin.token, body: { enabled: true } }), 200);
    return r.body.message;
  });

  server.close();
}

async function cleanup() {
  await Setting.updateOne({ key: 'platform' }, savedProgram ? { $set: { referral: savedProgram } } : { $unset: { referral: 1 } });
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Referral.deleteMany({ $or: [{ referrer: { $in: userIds } }, { referee: { $in: userIds } }] });
  await ReferralCode.deleteMany({ name: { $in: ['Partner Rahul', 'Clash', 'Dup', 'Partner'] }, code: { $regex: RUN.slice(-6) } });
  if (ids.code) await ReferralCode.deleteOne({ _id: ids.code });
  await Notification.deleteMany({ $or: [{ booking: { $in: bookingIds } }, { user: { $in: userIds } }] });
  await Seat.deleteMany({ schedule: ids.schedule });
  await Booking.deleteMany({ _id: { $in: bookingIds } });
  await Schedule.deleteMany({ _id: ids.schedule });
  await Route.deleteMany({ _id: ids.route });
  await Bus.deleteMany({ _id: ids.bus });
  await Operator.deleteMany({ _id: ids.op });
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
