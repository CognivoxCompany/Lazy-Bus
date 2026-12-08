/**
 * Coupons: CRUD, checks, discount in bookings, usage limits, reschedule, cancel, report E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end.
 *
 * Run:  npm run test:coupons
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
    firstName: 'Coupon', lastName: tag, email: `lazybus.coupons.${tag}.${RUN.toLowerCase()}@example.com`,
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
  console.log(`Running coupons E2E (run ${RUN}) against ${BASE}\n`);

  const settings = await getSettingsDoc();
  const admin = await makeUser('admin', 'admin');
  const T = admin.token;
  const date = addDays(todayIST(), 3);
  const wd = weekdayOf(date);
  const post = (url, body) => call('POST', url, { token: T, body });

  // Fixture: operator → 10-seat bus → route → daily schedule at ₹799
  const op = (await post('/admin/operators', { name: `Coupon Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await post('/admin/buses', { operator: op._id, name: 'Price Coach', regNo: `CP ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 10 })).body.data.item; ids.bus = bus._id;
  const route = (await post('/admin/routes', { code: `CPN-${RUN.slice(-5)}`, fromCity: `Ccity${RUN}`, toCity: `Dcity${RUN}`, distanceKm: 100, durationMinutes: 120 })).body.data.item; ids.route = route._id;
  const sch = (await post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '23:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 799 })).body.data.item; ids.schedule = sch._id;

  const trip = async () => {
    const r = await call('GET', `/admin/trips?route=${route._id}&date=${date}`, { token: T });
    expectStatus(r, 200);
    return r.body.data.items.find((t) => t.scheduleId === sch._id);
  };

  const C = (code) => `${code}${RUN.slice(-5)}`;
  const mkCoupon = async (body) => {
    const r = await post('/admin/coupons', { name: 'Test offer', discountType: 'percent', discountValue: 10, ...body });
    if (r.status === 201) ids.coupons.push(r.body.data.item._id);
    return r;
  };
  const quote = (body) => post('/admin/bookings/quote', { scheduleId: sch._id, travelDate: date, seatCount: 2, ...body });
  let seatNo = 0;
  const seatList = (await call('GET', `/admin/schedules/${sch._id}/seats?date=${date}`, { token: T })).body.data;
  const nextSeat = () => seatList.seatNumbers[seatNo++];
  const book = (couponCode, { seats = 2, phone = '9876500001', method = 'upi' } = {}) => post('/admin/bookings', {
    scheduleId: sch._id, travelDate: date, paymentMethod: method, couponCode,
    contact: { name: 'Coupon Tester', phone },
    passengers: Array.from({ length: seats }, (_, i) => ({ name: `Rider ${i + 1}`, age: 30, gender: 'male', seatNo: nextSeat() })),
  });
  const plain = (await quote({})).body.data.fare;
  const seatFare = plain.seatFare;
  let pct, flat;

  await test('Create percent + flat coupons; code is upper-cased', async () => {
    const a = await mkCoupon({ code: C('save').toLowerCase(), name: `Save 20 ${RUN}`, discountValue: 20, maxDiscount: 150, category: 'festival' });
    expectStatus(a, 201); pct = a.body.data.item;
    expect(pct.code === C('SAVE'), `code ${pct.code}`);
    expect(pct.state === 'live' && pct.stats.uses === 0, `state ${pct.state}`);
    const b = await mkCoupon({ code: C('FLAT'), name: `Flat 50 ${RUN}`, discountType: 'flat', discountValue: 50, maxDiscount: 999 });
    expectStatus(b, 201); flat = b.body.data.item;
    expect(flat.maxDiscount === 0, 'flat coupon has no cap');
    const dup = await mkCoupon({ code: C('SAVE') });
    expect(dup.status === 409, `duplicate -> ${dup.status}`);
    return `${pct.code}, ${flat.code}`;
  });

  await test('Coupon validation', async () => {
    const rs = await Promise.all([
      mkCoupon({ code: 'A B' }), mkCoupon({ code: C('P'), discountValue: 150 }),
      mkCoupon({ code: C('D'), validFrom: '2030-02-01', validTo: '2030-01-01' }),
      mkCoupon({ code: C('R'), routes: ['0123456789abcdef01234567'] }), mkCoupon({ code: C('M'), paymentMethods: ['bitcoin'] }),
    ]);
    rs.forEach((x, i) => expect(x.status === 400, `case ${i + 1} -> ${x.status}`));
    return rs.map((x) => x.body.message).join(' | ');
  });

  await test('Quote: percent coupon is capped by max discount; GST on discounted amount', async () => {
    const r = await quote({ couponCode: pct.code.toLowerCase() });
    expectStatus(r, 200);
    const f = r.body.data.fare;
    const want = Math.floor(Math.min(plain.seatTotal * 0.2, 150));
    expect(f.discount === want, `discount ${f.discount} want ${want}`);
    const gst = Math.round(((f.seatTotal - want) * f.gstRate) / 100 * 100) / 100;
    expect(f.gst === gst && f.total === Math.round((f.seatTotal - want + f.convenienceFee + gst) * 100) / 100, `gst ${f.gst} total ${f.total}`);
    expect(f.total < plain.total, 'cheaper than without coupon');
    return `seats ₹${f.seatTotal} − ₹${f.discount} → total ₹${f.total} (was ₹${plain.total})`;
  });

  await test('Quote refuses: unknown, inactive, expired, upcoming, min amount, wrong route, payment method', async () => {
    const other = await post('/admin/routes', { code: `CPO-${RUN.slice(-5)}`, fromCity: `Ocity${RUN}`, toCity: `Pcity${RUN}`, distanceKm: 50, durationMinutes: 60 });
    ids.route2 = other.body.data.item._id;
    const mk = [
      await mkCoupon({ code: C('OFF'), status: 'inactive' }),
      await mkCoupon({ code: C('OLD'), validFrom: '2020-01-01', validTo: '2020-01-31' }),
      await mkCoupon({ code: C('SOON'), validFrom: '2099-01-01' }),
      await mkCoupon({ code: C('BIG'), minBookingAmount: plain.seatTotal + 1 }),
      await mkCoupon({ code: C('ROUTE'), routes: [ids.route2] }),
      await mkCoupon({ code: C('CARD'), paymentMethods: ['card'] }),
    ];
    mk.forEach((x) => expectStatus(x, 201));
    expect(mk[1].body.data.item.state === 'expired' && mk[2].body.data.item.state === 'upcoming', 'states');
    const codes = ['NOPE' + RUN, C('OFF'), C('OLD'), C('SOON'), C('BIG'), C('ROUTE'), C('CARD')];
    const rs = await Promise.all(codes.map((c) => quote({ couponCode: c, paymentMethod: 'upi' })));
    rs.forEach((x, i) => expect(x.status === 400, `${codes[i]} -> ${x.status}`));
    const ok = await quote({ couponCode: C('CARD'), paymentMethod: 'card' });
    expectStatus(ok, 200);
    return rs.map((x) => x.body.message).join(' | ');
  });

  let b1;
  await test('Booking with coupon: discount saved, ledger = discounted total, use counted', async () => {
    const r = await book(flat.code);
    expectStatus(r, 201); b1 = r.body.data.booking;
    expect(b1.fare.discount === 50 && b1.fare.couponCode === flat.code, `fare ${JSON.stringify(b1.fare)}`);
    const pays = await Payment.find({ booking: b1._id }).lean();
    expect(pays.length === 1 && pays[0].amount === b1.fare.total, `paid ${pays[0]?.amount} vs ${b1.fare.total}`);
    const c = await Coupon.findById(flat._id).lean();
    expect(c.usedCount === 1, `usedCount ${c.usedCount}`);
    const g = await call('GET', `/admin/coupons/${flat._id}`, { token: T });
    expect(g.body.data.item.stats.uses === 1 && g.body.data.item.stats.discountGiven === 50, `stats ${JSON.stringify(g.body.data.item.stats)}`);
    return `₹${b1.fare.seatTotal} − ₹50 → ₹${b1.fare.total}`;
  });

  await test('Per-customer limit and first-time-only', async () => {
    const once = await mkCoupon({ code: C('ONCE'), perUserLimit: 1 });
    const fresh = await mkCoupon({ code: C('NEW'), newUsersOnly: true });
    expectStatus(once, 201); expectStatus(fresh, 201);
    const r1 = await book(C('ONCE'), { seats: 1, phone: '9876500002' });
    expectStatus(r1, 201);
    const r2 = await book(C('ONCE'), { seats: 1, phone: '+91 98765 00002' });
    expect(r2.status === 400, `second use -> ${r2.status}`);
    const r3 = await book(C('NEW'), { seats: 1, phone: '9876500001' }); // has b1 already
    expect(r3.status === 400, `not first-time -> ${r3.status}`);
    const r4 = await quote({ couponCode: C('NEW'), phone: '9876500099' });
    expectStatus(r4, 200);
    const r5 = await quote({ couponCode: C('NEW') });
    expect(r5.status === 400, `no phone -> ${r5.status}`);
    return `${r2.body.message} | ${r3.body.message}`;
  });

  await test('Total usage limit: last use goes to only one of two parallel bookings', async () => {
    const one = await mkCoupon({ code: C('LAST'), usageLimit: 1 });
    expectStatus(one, 201);
    const [x, y] = await Promise.all([book(C('LAST'), { seats: 1, phone: '9876500003' }), book(C('LAST'), { seats: 1, phone: '9876500004' })]);
    const codes = [x.status, y.status].sort();
    expect(codes[0] === 201 && codes[1] !== 201, `statuses ${codes}`);
    const c = await Coupon.findById(one.body.data.item._id).lean();
    expect(c.usedCount === 1, `usedCount ${c.usedCount}`);
    const st = (await call('GET', `/admin/coupons/${c._id}`, { token: T })).body.data.item.state;
    expect(st === 'exhausted', `state ${st}`);
    return `${codes.join(' / ')} → ${(x.status === 201 ? y : x).body.message}`;
  });

  await test('Reschedule keeps the coupon on the new fare', async () => {
    const seats = [nextSeat(), nextSeat()];
    const r = await post(`/admin/bookings/${b1._id}/reschedule`, { scheduleId: sch._id, travelDate: date, seats, reason: 'Seat change' });
    expectStatus(r, 200);
    const nb = r.body.data.booking;
    expect(nb.fare.couponCode === flat.code && nb.fare.discount === 50, `fare ${JSON.stringify(nb.fare)}`);
    return `discount ₹${nb.fare.discount}, difference ₹${r.body.data.fareDifference}`;
  });

  await test('Used coupon: cannot delete or change code; can deactivate', async () => {
    const d = await call('DELETE', `/admin/coupons/${flat._id}`, { token: T });
    expect(d.status === 400, `delete -> ${d.status}`);
    const p = await call('PATCH', `/admin/coupons/${flat._id}`, { token: T, body: { code: C('FLAT2') } });
    expect(p.status === 400, `code change -> ${p.status}`);
    const u = await call('PATCH', `/admin/coupons/${pct._id}`, { token: T, body: { code: C('SAVE2') } });
    expectStatus(u, 200);
    const del = await call('DELETE', `/admin/coupons/${pct._id}`, { token: T });
    expectStatus(del, 200);
    ids.coupons = ids.coupons.filter((x) => x !== pct._id);
    return d.body.message;
  });

  await test('Usage report counts live coupon bookings', async () => {
    const r = await call('GET', '/admin/coupons/report', { token: T });
    expectStatus(r, 200);
    const row = r.body.data.coupons.find((c) => c.code === flat.code);
    expect(row && row.uses === 1 && row.discountGiven === 50 && row.uniqueUsers === 1, `row ${JSON.stringify(row)}`);
    expect(r.body.data.trend.length === 30 && r.body.data.totals.uses >= 3, `trend ${r.body.data.trend.length}, uses ${r.body.data.totals.uses}`);
    return `total uses ${r.body.data.totals.uses}, discount ₹${r.body.data.totals.discountGiven}`;
  });

  await test('Cancel gives the use back', async () => {
    const r = await post(`/admin/bookings/${b1._id}/cancel`, { reason: 'Test cancel' });
    expectStatus(r, 200);
    const c = await Coupon.findById(flat._id).lean();
    expect(c.usedCount === 0, `usedCount ${c.usedCount}`);
    const rep = await call('GET', '/admin/coupons/report', { token: T });
    expect(!rep.body.data.coupons.find((x) => x.code === flat.code), 'cancelled booking left out of report');
    return 'usedCount 1 → 0';
  });

  server.close();
}

async function cleanup() {
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Seat.deleteMany({ schedule: ids.schedule });
  await Booking.deleteMany({ _id: { $in: bookingIds } });
  await Coupon.deleteMany({ $or: [{ _id: { $in: ids.coupons } }, { code: new RegExp(`${RUN.slice(-5)}$`) }] });
  await Schedule.deleteMany({ route: ids.route });
  await Route.deleteMany({ _id: { $in: [ids.route, ids.route2].filter(Boolean) } });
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
