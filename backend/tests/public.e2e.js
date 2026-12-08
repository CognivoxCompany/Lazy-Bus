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
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const routeIds = [];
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

  await test('Public settings, content and pages work without login', async () => {
    const [s, c, p] = await Promise.all([call('GET', '/settings/public'), call('GET', '/content/public'), call('GET', '/content/pages/not-a-page')]);
    expectStatus(s, 200); expectStatus(c, 200); expectStatus(p, 404);
    expect(s.body.data.settings && 'platformName' in s.body.data.settings, 'settings shape');
    expect(Array.isArray(c.body.data.banners) && Array.isArray(c.body.data.faqs), 'content shape');
    return 'ok';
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
    await Schedule.deleteMany({ route: { $in: routeIds } });
    await Route.deleteMany({ _id: { $in: routeIds } });
    await Session.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
    const failed = results.filter((r) => !r.ok).length;
    console.log(`\n${results.length - failed}/${results.length} passed. Test data removed.`);
    await mongoose.disconnect();
    process.exit(failed ? 1 : 0);
  });
