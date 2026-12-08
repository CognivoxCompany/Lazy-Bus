/**
 * Pricing: fare rules, dynamic surge, preview, bulk change, history E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end.
 *
 * Run:  npm run test:pricing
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
const { getSettingsDoc } = require('../src/services/settings.service');
const Payment = require('../src/models/Payment');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays, weekdayOf } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const ids = { op: null, bus: null, route: null, schedule: null, rules: [] };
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
    firstName: 'Price', lastName: tag, email: `lazybus.pricing.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active', ...extra,
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await Promise.all([FareRule, PriceLog, Schedule, Seat, Booking, Payment, User, Session].map((M) => M.syncIndexes()));
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running pricing E2E (run ${RUN}) against ${BASE}\n`);

  const settings = await getSettingsDoc();
  dynamicBefore = JSON.parse(JSON.stringify(settings.dynamicPricing));
  const admin = await makeUser('admin', 'admin');
  const T = admin.token;
  const date = addDays(todayIST(), 3);
  const wd = weekdayOf(date);
  const post = (url, body) => call('POST', url, { token: T, body });

  // Fixture: operator → 10-seat bus → route → daily schedule at ₹799
  const op = (await post('/admin/operators', { name: `Price Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await post('/admin/buses', { operator: op._id, name: 'Price Coach', regNo: `PR ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 10 })).body.data.item; ids.bus = bus._id;
  const route = (await post('/admin/routes', { code: `PRC-${RUN.slice(-5)}`, fromCity: `Pcity${RUN}`, toCity: `Qcity${RUN}`, distanceKm: 100, durationMinutes: 120 })).body.data.item; ids.route = route._id;
  const sch = (await post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '23:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 799 })).body.data.item; ids.schedule = sch._id;
  await call('PUT', '/admin/pricing/dynamic', { token: T, body: { enabled: false } });

  const trip = async () => {
    const r = await call('GET', `/admin/trips?route=${route._id}&date=${date}`, { token: T });
    expectStatus(r, 200);
    return r.body.data.items.find((t) => t.scheduleId === sch._id);
  };
  let weekend, festival;

  await test('No rule: seat fare = base fare (no rounding)', async () => {
    const t = await trip();
    expect(t.seatFare === 799 && t.fareRule === '' && t.surgePercent === 0, `trip ${JSON.stringify({ s: t.seatFare, r: t.fareRule })} (a live global rule may apply)`);
    return '₹799';
  });
  await test('Weekday rule +10% applies, rounded to ₹10', async () => {
    const r = await post('/admin/fare-rules', { name: `Weekend ${RUN}`, category: 'weekend', route: route._id, days: [wd], adjustType: 'percent', adjustValue: 10, priority: 90 });
    expectStatus(r, 201); weekend = r.body.data.item; ids.rules.push(weekend._id);
    expect(weekend.state === 'live', `state ${weekend.state}`);
    const t = await trip();
    expect(t.seatFare === 880 && t.fareRule === weekend.name, `fare ${t.seatFare} rule ${t.fareRule}`);
    return '799 × 1.10 = 878.9 → ₹880';
  });
  await test('Higher-priority rule wins over the other', async () => {
    const r = await post('/admin/fare-rules', { name: `Festival ${RUN}`, category: 'festival', operator: op._id, dateFrom: date, dateTo: date, adjustType: 'flat', adjustValue: -100, priority: 95 });
    expectStatus(r, 201); festival = r.body.data.item; ids.rules.push(festival._id);
    const t = await trip();
    expect(t.seatFare === 700 && t.fareRule === festival.name, `fare ${t.seatFare} rule ${t.fareRule}`);
    return 'priority 95 (−₹100) beats 90 (+10%) → ₹700';
  });
  await test('Same priority: the bigger fare wins (only one rule applies)', async () => {
    const r = await call('PATCH', `/admin/fare-rules/${festival._id}`, { token: T, body: { adjustValue: 200, priority: 90 } });
    expectStatus(r, 200);
    const t = await trip();
    expect(t.seatFare === 1000 && t.fareRule === festival.name, `fare ${t.seatFare} rule ${t.fareRule}`);
    return '+₹200 (999) beats +10% (878.9) → ₹1000, not stacked';
  });
  await test('Non-matching rules are ignored (other day / other bus type / expired)', async () => {
    const a = await post('/admin/fare-rules', { name: `Other day ${RUN}`, route: route._id, days: [(wd + 1) % 7], adjustType: 'percent', adjustValue: 50, priority: 100 });
    const b = await post('/admin/fare-rules', { name: `Seater only ${RUN}`, route: route._id, busTypes: ['AC Seater'], adjustType: 'percent', adjustValue: 50, priority: 100 });
    const c = await post('/admin/fare-rules', { name: `Old ${RUN}`, route: route._id, dateFrom: '2020-01-01', dateTo: '2020-01-31', adjustType: 'percent', adjustValue: 50, priority: 100 });
    [a, b, c].forEach((x) => { expectStatus(x, 201); ids.rules.push(x.body.data.item._id); });
    expect(c.body.data.item.state === 'expired', 'expired state');
    const t = await trip();
    expect(t.seatFare === 1000, `fare ${t.seatFare}`);
    return 'still ₹1000';
  });
  await test('Rule validation', async () => {
    const bad = (body) => post('/admin/fare-rules', { name: 'Bad rule', adjustType: 'percent', adjustValue: 10, ...body });
    const rs = await Promise.all([bad({ adjustValue: 500 }), bad({ dateFrom: '2030-02-01', dateTo: '2030-01-01' }), bad({ adjustValue: 0 }), bad({ days: [9] }), bad({ busTypes: ['Rocket'] })]);
    rs.forEach((x, i) => expect(x.status === 400, `case ${i + 1} -> ${x.status}`));
    return rs.map((x) => x.body.message).join(' | ');
  });
  await test('Booking stores rule + base fare; dynamic surge raises later fares', async () => {
    const bk = await post('/admin/bookings', { scheduleId: sch._id, travelDate: date, passengers: [{ name: 'Asha Rao', age: 30, gender: 'female', seatNo: '1' }], contact: { name: 'Asha Rao', phone: '+91 9876500000' }, paymentMethod: 'cash' });
    expectStatus(bk, 201);
    const f = bk.body.data.booking.fare;
    expect(f.seatFare === 1000 && f.baseFare === 799 && f.fareRule === festival.name && f.surgePercent === 0, `fare ${JSON.stringify(f)}`);
    const d = await call('PUT', '/admin/pricing/dynamic', { token: T, body: { enabled: true, tiers: [{ occupancy: 50, percent: 20 }, { occupancy: 10, percent: 10 }] } });
    expectStatus(d, 200);
    expect(d.body.data.dynamicPricing.tiers[0].occupancy === 10, 'tiers not sorted');
    const t = await trip();
    expect(t.surgePercent === 10 && t.seatFare === 1100, `surge ${t.surgePercent} fare ${t.seatFare}`);
    const dup = await call('PUT', '/admin/pricing/dynamic', { token: T, body: { tiers: [{ occupancy: 10, percent: 1 }, { occupancy: 10, percent: 2 }] } });
    expectStatus(dup, 400);
    await call('PUT', '/admin/pricing/dynamic', { token: T, body: { enabled: false } });
    return 'booked at ₹1000; at 10% full → +10% → ₹1100';
  });
  await test('Preview shows base, rule, occupancy and final fare', async () => {
    const r = await call('GET', `/admin/pricing/preview?date=${date}&route=${route._id}`, { token: T });
    expectStatus(r, 200);
    const it = r.body.data.items.find((x) => x.scheduleId === sch._id);
    expect(it && it.baseFare === 799 && it.seatFare === 1000 && it.rule?.name === festival.name && it.booked === 1 && it.occupancy === 10 && it.runs, `item ${JSON.stringify(it)}`);
    const bad = await call('GET', '/admin/pricing/preview?date=soon', { token: T });
    expectStatus(bad, 400);
    return `occupancy ${it.occupancy}%`;
  });
  await test('Bulk base-fare change: dry run, apply, logged', async () => {
    const dry = await post('/admin/pricing/bulk-adjust', { route: route._id, percent: 10, dryRun: true });
    expectStatus(dry, 200);
    expect(dry.body.data.changed === 1 && dry.body.data.preview[0].newValue === 880, `dry ${JSON.stringify(dry.body.data)}`);
    expect((await Schedule.findById(sch._id).lean()).baseFare === 799, 'dry run changed data');
    const real = await post('/admin/pricing/bulk-adjust', { route: route._id, percent: 10 });
    expectStatus(real, 200);
    expect((await Schedule.findById(sch._id).lean()).baseFare === 880, 'not applied');
    const zero = await post('/admin/pricing/bulk-adjust', { route: route._id, percent: 0 });
    expectStatus(zero, 400);
    return '₹799 → ₹880';
  });
  await test('History records base fare edits, bulk changes, rule changes and surge', async () => {
    const p = await call('PATCH', `/admin/schedules/${sch._id}`, { token: T, body: { baseFare: 900 } });
    expectStatus(p, 200);
    const del = await call('DELETE', `/admin/fare-rules/${weekend._id}`, { token: T });
    expectStatus(del, 200);
    const h = await call('GET', `/admin/pricing/history?limit=100`, { token: T });
    expectStatus(h, 200);
    const mine = h.body.data.items.filter((x) => String(x.by?._id) === String(admin.user._id));
    const kinds = new Set(mine.map((x) => x.kind));
    ['base_fare', 'bulk', 'rule_created', 'rule_updated', 'rule_deleted', 'dynamic'].forEach((k) => expect(kinds.has(k), `missing ${k}`));
    const bf = mine.find((x) => x.kind === 'base_fare');
    expect(bf.oldValue === 880 && bf.newValue === 900, `base_fare ${bf.oldValue}->${bf.newValue}`);
    return [...kinds].join(', ');
  });

  server.close();
}

async function cleanup() {
  if (dynamicBefore) {
    const s = await getSettingsDoc();
    s.dynamicPricing = dynamicBefore;
    await s.save();
  }
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Seat.deleteMany({ schedule: ids.schedule });
  await Booking.deleteMany({ _id: { $in: bookingIds } });
  await FareRule.deleteMany({ $or: [{ _id: { $in: ids.rules } }, { name: new RegExp(RUN) }] });
  await PriceLog.deleteMany({ by: { $in: userIds } });
  await Schedule.deleteMany({ route: ids.route });
  await Route.deleteMany({ _id: ids.route });
  await Bus.deleteMany({ _id: ids.bus });
  await Operator.deleteMany({ _id: ids.op });
  await Session.deleteMany({ user: { $in: userIds } });
  await User.deleteMany({ _id: { $in: userIds } });
}

main()
  .catch((e) => { console.error('Fatal:', e); results.push({ name: 'fatal', ok: false, detail: e.message }); })
  .finally(async () => {
    try { await cleanup(); console.log('\nTest data removed, surge setting restored.'); } catch (e) { console.error('Cleanup error:', e.message); }
    const failed = results.filter((r) => !r.ok).length;
    console.log(`${results.length - failed}/${results.length} passed`);
    await mongoose.connection.close();
    process.exit(failed ? 1 : 0);
  });
