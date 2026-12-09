/**
 * Customer website public API (cities, popular routes) and customer profile — E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end.
 *
 * Run:  npm run test:public
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Route = require('../src/models/Route');
const Schedule = require('../src/models/Schedule');
const Coupon = require('../src/models/Coupon');
const Otp = require('../src/models/Otp');
const { hashOtp } = require('../src/services/otp.service');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const routeIds = [];
const couponCodes = [];
const regEmails = [];
let BASE;

async function call(method, url, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await res.json(); } catch (_) { /* empty */ }
  return { status: res.status, body: json, headers: res.headers };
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

async function makeUser(tag, role, extra = {}) {
  const u = await User.create({
    firstName: '', lastName: '', email: `lazybus.public.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active', ...extra,
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function makeRoute(tag, from, to, status = 'active') {
  const r = await Route.create({
    name: `${from} - ${to}`, code: `T${RUN.slice(-6)}${tag}`.slice(0, 20), fromCity: from, toCity: to,
    distanceKm: 300, durationMinutes: 360, status,
  });
  routeIds.push(r._id);
  return r;
}
const fakeId = () => new mongoose.Types.ObjectId();
const schedule = (route, extra = {}) => Schedule.create({
  route: route._id, bus: fakeId(), operator: fakeId(), departureTime: '21:30', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 750, ...extra,
});

async function main() {
  await connectDB(mongoose);
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running public E2E (run ${RUN}) against ${BASE}\n`);

  const today = todayIST();
  const A = `Alpha${RUN}`; const B = `Bravo${RUN}`; const C = `Charlie${RUN}`; const D = `Delta${RUN}`; const E = `Echo${RUN}`;
  const live = await makeRoute('L', A, B);
  await schedule(live, { baseFare: 900 });
  await schedule(live, { baseFare: 650, departureTime: '06:00' });
  await schedule(live, { baseFare: 100, status: 'inactive' }); // ignored: not running
  await schedule(live, { baseFare: 50, validTo: addDays(today, -1) }); // ignored: ended
  const inactiveRoute = await makeRoute('I', C, D, 'inactive');
  await schedule(inactiveRoute);
  const ended = await makeRoute('E', A, E);
  await schedule(ended, { validTo: addDays(today, -3) });
  await makeRoute('N', E, C); // no schedule at all

  await test('Cities list only routes with a running bus (no login needed)', async () => {
    const r = await call('GET', '/public/cities');
    expectStatus(r, 200);
    const { from, to, pairs } = r.body.data;
    expect(from.includes(A) && to.includes(B), 'live route missing');
    expect(!from.includes(C) && !to.includes(D), 'inactive route listed');
    expect(!to.includes(E) && !from.includes(E), 'route without a running schedule listed');
    expect(pairs.some((p) => p.from === A && p.to === B), 'pair missing');
    expect(/max-age=120/.test(r.headers.get('cache-control') || ''), 'no cache header');
    const sorted = [...from].sort((x, y) => x.localeCompare(y));
    expect(JSON.stringify(sorted) === JSON.stringify(from), 'cities not sorted');
    return `${from.length} from-cities`;
  });

  await test('Popular routes: lowest live fare, departures, no booking counts', async () => {
    const r = await call('GET', '/public/popular-routes');
    expectStatus(r, 200);
    const items = r.body.data.items;
    expect(Array.isArray(items) && items.length <= 6, 'bad list');
    items.forEach((it) => expect(!('bookings' in it) && !('_id' in it), 'private fields exposed'));
    expect(!items.some((it) => it.from === C || it.to === E), 'dead route listed');
    const mine = items.find((it) => it.from === A && it.to === B);
    if (mine) {
      expect(mine.fromFare === 650, `fromFare ${mine.fromFare}, want 650`);
      expect(mine.departures === 2, `departures ${mine.departures}, want 2`);
      expect(mine.durationMinutes === 360 && mine.distanceKm === 300, 'route details wrong');
      return 'test route: ₹650, 2 departures';
    }
    return `${items.length} routes (test route not in top 6)`;
  });

  await test('Recommended routes: by city, by boarding stop / landmark, nothing for unknown places', async () => {
    const stopRoute = await makeRoute('S', `Foxtrot${RUN}`, `Golf${RUN}`);
    await Route.updateOne({ _id: stopRoute._id }, { $set: { stops: [
      { name: `Hotel${RUN} Chowk`, city: `Midway${RUN}`, type: 'boarding', offsetMinutes: 60 },
      { name: `Dropzone${RUN}`, city: `Golf${RUN}`, type: 'dropping', offsetMinutes: 300 },
    ] } });
    await schedule(stopRoute, { baseFare: 400 });
    const q = async (places) => (await call('GET', `/public/recommended-routes?places=${encodeURIComponent(places)}`)).body.data.items;
    const byCity = await q(`${A.toLowerCase()},Some State`);
    expect(byCity.some((x) => x.from === A && x.to === B && x.nearStop === A), JSON.stringify(byCity));
    expect(!byCity.some((x) => x.from === C), 'dead route recommended');
    byCity.forEach((it) => expect(!('bookings' in it) && !('_route' in it) && !('score' in it), 'private fields exposed'));
    const byStopCity = await q(`Midway${RUN}`);
    expect(byStopCity.length === 1 && byStopCity[0].nearStop === `Hotel${RUN} Chowk` && byStopCity[0].fromFare === 400, JSON.stringify(byStopCity));
    const byLandmark = await q(`Some Street,Hotel${RUN} Chowk`);
    expect(byLandmark.some((x) => x.from === `Foxtrot${RUN}`), 'landmark match');
    expect((await q(`Dropzone${RUN}`)).length === 0, 'dropping stop must not count');
    expect((await q(`Nowhere${RUN}`)).length === 0, 'unknown place');
    expectStatus(await call('GET', '/public/recommended-routes'), 200);
    return `${byCity.length} by city`;
  });

  await test('Public settings, content and pages work without login', async () => {
    const [s, c, p] = await Promise.all([call('GET', '/settings/public'), call('GET', '/content/public'), call('GET', '/content/pages/not-a-page')]);
    expectStatus(s, 200); expectStatus(c, 200); expectStatus(p, 404);
    expect(s.body.data.settings && 'platformName' in s.body.data.settings, 'settings shape');
    expect(Array.isArray(c.body.data.banners) && Array.isArray(c.body.data.faqs), 'content shape');
    return 'ok';
  });


  const C1 = `LIVE${RUN.slice(-6)}`; const C2 = `OFF${RUN.slice(-6)}`; const C3 = `OLD${RUN.slice(-6)}`;
  couponCodes.push(C1, C2, C3);
  await Coupon.create([
    { code: C1, name: 'Live offer', description: 'Test', discountType: 'percent', discountValue: 10, maxDiscount: 300, minBookingAmount: 500 },
    { code: C2, name: 'Switched off', discountType: 'flat', discountValue: 50, status: 'inactive' },
    { code: C3, name: 'Expired', discountType: 'flat', discountValue: 50, validTo: addDays(today, -1) },
  ]);

  await test('Offers list only live coupons, with a readable offer line', async () => {
    const r = await call('GET', '/public/offers');
    expectStatus(r, 200);
    const items = r.body.data.items;
    const live = items.find((c) => c.code === C1);
    expect(live && live.offerText === '10% off, up to ₹300 on bookings above ₹500', `offerText: ${live && live.offerText}`);
    expect(!items.some((c) => c.code === C2 || c.code === C3), 'inactive/expired coupon listed');
    expect(!('usedCount' in live) && !('usageLimit' in live) && !('_id' in live), 'private fields exposed');
    return `${items.length} live`;
  });

  await test('Home returns everything the app home screen needs in one call', async () => {
    const r = await call('GET', '/public/home');
    expectStatus(r, 200);
    const d = r.body.data;
    ['settings', 'cities', 'popularRoutes', 'banners', 'offerBanners', 'offers'].forEach((k) => expect(k in d, `missing ${k}`));
    expect(d.cities.from.includes(A) && d.offers.length <= 5, 'cities / offers');
    expect(d.popularRoutes.some((x) => x.from === A && x.to === B), 'popular route');
    return 'ok';
  });

  const verify = async (email, otp, extra = {}) => {
    await Otp.create({ email, otpHash: hashOtp(email, otp), expiresAt: new Date(Date.now() + 300000) });
    return call('POST', '/auth/email-otp/verify', { body: { email, otp, ...extra } });
  };

  await test('Register tab: new account gets name and contact phone (not a verified phone)', async () => {
    const email = `lazybus.public.reg.${RUN.toLowerCase()}@example.com`; regEmails.push(email);
    const bad = await call('POST', '/auth/email-otp/verify', { body: { email, otp: '123456', firstName: '<b>', phone: 'abc' } });
    expectStatus(bad, 400);
    const r = await verify(email, '482915', { firstName: 'Neha', lastName: 'Verma', phone: '98765 43210', role: 'admin' });
    expectStatus(r, 201);
    const u = r.body.data.user;
    expect(u.firstName === 'Neha' && u.lastName === 'Verma' && u.role === 'customer', 'name / role');
    expect(u.contactPhone === '+919876543210' && !u.phone && !u.isPhoneVerified, `phone ${u.contactPhone} / ${u.phone}`);
    return 'Neha Verma, +919876543210';
  });

  await test('Register details never overwrite an existing name', async () => {
    const email = regEmails[0];
    const r = await verify(email, '135790', { firstName: 'Someone', lastName: 'Else', phone: '9000000000' });
    expectStatus(r, 200);
    const u = r.body.data.user;
    expect(u.firstName === 'Neha' && u.contactPhone === '+919876543210', 'existing data changed');
    return 'kept';
  });

  const cust = await makeUser('cust', 'customer');
  const admin = await makeUser('admin', 'admin', { firstName: 'Pub', lastName: 'Admin' });

  await test('Customer profile needs a customer login', async () => {
    const [anon, adm] = await Promise.all([call('GET', '/customer/profile'), call('GET', '/customer/profile', { token: admin.token })]);
    expectStatus(anon, 401); expectStatus(adm, 403);
    return '401 / 403';
  });

  await test('Customer can read and set their name', async () => {
    const g = await call('GET', '/customer/profile', { token: cust.token });
    expectStatus(g, 200);
    expect(g.body.data.user.firstName === '', 'new customer should have no name');
    const bad = await call('PATCH', '/customer/profile', { token: cust.token, body: { firstName: '' } });
    expectStatus(bad, 400);
    const sneaky = await call('PATCH', '/customer/profile', { token: cust.token, body: { firstName: 'Riya', role: 'admin' } });
    expect(sneaky.status === 400 || sneaky.body?.data?.user?.role === 'customer', 'role must not change');
    const u = await call('PATCH', '/customer/profile', { token: cust.token, body: { firstName: 'Riya', lastName: 'Sharma' } });
    expectStatus(u, 200);
    expect(u.body.data.user.firstName === 'Riya' && u.body.data.user.lastName === 'Sharma', 'name not saved');
    const db = await User.findById(cust.user._id).lean();
    expect(db.role === 'customer' && db.firstName === 'Riya', 'db mismatch');
    return 'Riya Sharma';
  });

  server.close();
}

main()
  .catch((e) => { console.error(e); results.push({ name: 'setup', ok: false }); })
  .finally(async () => {
    await Coupon.deleteMany({ code: { $in: couponCodes } });
    const regUsers = await User.find({ email: { $in: regEmails } }).distinct('_id');
    userIds.push(...regUsers);
    await Otp.deleteMany({ email: { $in: regEmails } });
    await Schedule.deleteMany({ route: { $in: routeIds } });
    await Route.deleteMany({ _id: { $in: routeIds } });
    await Session.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
    const failed = results.filter((r) => !r.ok).length;
    console.log(`\n${results.length - failed}/${results.length} passed. Test data removed.`);
    await mongoose.disconnect();
    process.exit(failed ? 1 : 0);
  });
