/**
 * Customer bus search, trip details, seat map (decks) and seat holds — E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end.
 *
 * Run:  npm run test:trips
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
const SeatHold = require('../src/models/SeatHold');
const Payment = require('../src/models/Payment');
const Notification = require('../src/models/Notification');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const ids = { buses: [], schedules: [] };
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

async function makeUser(tag, role) {
  const u = await User.create({
    firstName: 'Trip', lastName: tag, email: `lazybus.trips.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active',
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await SeatHold.syncIndexes();
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running trips E2E (run ${RUN}) against ${BASE}\n`);

  const T = (await makeUser('admin', 'admin')).token;
  const A = await makeUser('custa', 'customer');
  const B = await makeUser('custb', 'customer');
  const post = (url, body) => call('POST', url, { token: T, body });
  const FROM = `Tfrom${RUN}`; const TO = `Tto${RUN}`;
  const date = addDays(todayIST(), 2);

  const op = (await post('/admin/operators', { name: `Trip Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const sleeper = (await post('/admin/buses', { operator: op._id, name: 'Night Rider', regNo: `TS ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 30, amenities: ['AC', 'Wi-Fi', 'Blanket', 'Charging Port'] })).body.data.item;
  const seater = (await post('/admin/buses', { operator: op._id, name: 'Day Liner', regNo: `TD ${RUN.slice(-6)}`, type: 'Non-AC Seater', totalSeats: 40, amenities: ['Water Bottle'] })).body.data.item;
  ids.buses.push(sleeper._id, seater._id);
  const route = (await post('/admin/routes', {
    code: `TRP-${RUN.slice(-5)}`, fromCity: FROM, toCity: TO, distanceKm: 300, durationMinutes: 330,
    stops: [
      { name: `${FROM} ISBT`, city: FROM, type: 'boarding', offsetMinutes: 0 },
      { name: `${FROM} Bypass`, city: FROM, type: 'boarding', offsetMinutes: 20 },
      { name: `${TO} Bus Stand`, city: TO, type: 'dropping', offsetMinutes: 330 },
    ],
  })).body.data.item; ids.route = route._id;
  const night = (await post('/admin/schedules', { route: route._id, bus: sleeper._id, departureTime: '22:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 899 })).body.data.item;
  const morning = (await post('/admin/schedules', { route: route._id, bus: seater._id, departureTime: '07:30', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 499 })).body.data.item;
  ids.schedules.push(night._id, morning._id);
  expect(night && morning, 'setup failed');
  const q = `/public/trips?from=${encodeURIComponent(FROM)}&to=${encodeURIComponent(TO)}&date=${date}`;

  await test('Search needs from, to and a valid date', async () => {
    const rs = await Promise.all([
      call('GET', `/public/trips?to=${TO}&date=${date}`),
      call('GET', `/public/trips?from=${FROM}&to=${FROM}&date=${date}`),
      call('GET', `/public/trips?from=${FROM}&to=${TO}&date=2020-01-01`),
      call('GET', `${q}&sort=cheap`),
      call('GET', `${q}&amenities=Jacuzzi`),
    ]);
    rs.forEach((r) => expectStatus(r, 400));
    return '5 x 400';
  });

  await test('Search lists both buses with card fields and facets (no login)', async () => {
    const r = await call('GET', q);
    expectStatus(r, 200);
    const { items, total, facets } = r.body.data;
    expect(total === 2 && items.length === 2, `got ${items.length}`);
    expect(items[0].departureTime === '07:30', 'default sort is by departure');
    const n = items.find((x) => x.departureTime === '22:00');
    expect(n.isAc && n.isSleeper && n.arrivalDayOffset === 1 && n.arrivalTime === '03:30', 'night bus card');
    expect(n.arrivalDate === addDays(date, 1), 'arrival date');
    expect(n.boardingPoint === `${FROM} ISBT` && n.droppingPoint === `${TO} Bus Stand`, 'points');
    expect(n.seatsLeft === 30 && n.price > 0, 'seats / price');
    expect(facets.priceMin <= facets.priceMax && facets.ac === 1 && facets.nonAc === 1 && facets.sleeper === 1, 'facets');
    expect(facets.amenities.includes('Wi-Fi') && facets.amenities.includes('Water Bottle'), 'amenity facets');
    return `${items.length} buses, ₹${facets.priceMin}–₹${facets.priceMax}`;
  });

  await test('Filters and sorting', async () => {
    const get = async (extra) => (await call('GET', `${q}&${extra}`)).body.data.items.map((x) => x.departureTime);
    const checks = {
      'ac=ac': ['22:00'], 'ac=non_ac': ['07:30'], 'seat=sleeper': ['22:00'], 'seat=seater': ['07:30'],
      'departure=night': ['22:00'], 'departure=morning': ['07:30'], 'departure=early,afternoon': [],
      'amenities=Wi-Fi,Charging': ['22:00'], 'maxPrice=600': ['07:30'], 'minPrice=600': ['22:00'],
      'sort=price_desc': ['22:00', '07:30'], 'sort=departure_late': ['22:00', '07:30'], 'minRating=4': [],
    };
    for (const [k, want] of Object.entries(checks)) {
      const got = await get(k);
      expect(JSON.stringify(got) === JSON.stringify(want), `${k}: got ${JSON.stringify(got)}`);
    }
    return `${Object.keys(checks).length} cases`;
  });

  await test('Trip details: bus, points with times, policies', async () => {
    const r = await call('GET', `/public/trips/${night._id}?date=${date}`);
    expectStatus(r, 200);
    const d = r.body.data;
    expect(d.bus.name === 'Night Rider' && d.bus.amenities.includes('Blanket'), 'bus');
    expect(d.points.boarding.length === 2 && d.points.boarding[1].time === '22:20', 'boarding times');
    expect(d.points.dropping[0].time === '03:30' && d.points.dropping[0].dayOffset === 1, 'dropping time next day');
    expect(d.policies.seatHoldMinutes === 10 && d.policies.maxSeatsPerBooking > 0, 'policies');
    const bad = await call('GET', `/public/trips/${night._id}?date=2020-01-01`);
    expect(bad.status === 400, 'past date rejected');
    return 'ok';
  });

  await test('Seat map: sleeper has lower + upper deck, seater one deck', async () => {
    const s = (await call('GET', `/public/trips/${night._id}/seats?date=${date}`)).body.data;
    expect(s.kind === 'sleeper' && s.decks.length === 2, 'two decks');
    expect(s.decks[0].name === 'lower' && s.decks[0].seats.length === 15 && s.decks[1].seats.length === 15, 'deck sizes');
    expect(s.decks[0].cols === 3 && s.decks[0].seats.every((x) => x.status === 'available'), 'all free');
    const m = (await call('GET', `/public/trips/${morning._id}/seats?date=${date}`)).body.data;
    expect(m.kind === 'seater' && m.decks.length === 1 && m.decks[0].cols === 4 && m.decks[0].rows === 10, 'seater layout');
    return 'sleeper 15+15, seater 10x4';
  });

  const hold = (who, seats, sch = night._id) => call('POST', '/customer/seat-holds', { token: who.token, body: { scheduleId: sch, travelDate: date, seats } });

  await test('Seat hold needs a customer login and valid seats', async () => {
    const anon = await call('POST', '/customer/seat-holds', { body: { scheduleId: night._id, travelDate: date, seats: ['1'] } });
    expectStatus(anon, 401);
    const adm = await call('POST', '/customer/seat-holds', { token: T, body: { scheduleId: night._id, travelDate: date, seats: ['1'] } });
    expectStatus(adm, 403);
    expectStatus(await hold(A, ['99']), 400);
    expectStatus(await hold(A, ['1', '1']), 400);
    expectStatus(await hold(A, ['1', '2', '3', '4', '5', '6', '7', '8']), 400);
    return '401 / 403 / 400';
  });

  await test('Customer A holds seats; B sees them as held, A as mine', async () => {
    const r = await hold(A, ['1', '2']);
    expectStatus(r, 200);
    expect(new Date(r.body.data.hold.expiresAt) > new Date(), 'expiry');
    const forB = (await call('GET', `/public/trips/${night._id}/seats?date=${date}`, { token: B.token })).body.data;
    const forA = (await call('GET', `/public/trips/${night._id}/seats?date=${date}`, { token: A.token })).body.data;
    const st = (m, no) => m.decks.flatMap((d) => d.seats).find((x) => x.seatNo === no).status;
    expect(st(forB, '1') === 'held' && st(forA, '1') === 'mine' && st(forA, '3') === 'available', 'statuses');
    expect(forA.myHold && forA.myHold.seats.join() === '1,2' && !forB.myHold, 'myHold');
    const list = (await call('GET', q)).body.data.items.find((x) => x.departureTime === '22:00');
    expect(list.seatsLeft === 28, `search seatsLeft ${list.seatsLeft}`);
    return '1,2 held';
  });

  await test('Held seats cannot be taken by another customer or the admin counter', async () => {
    const r = await hold(B, ['2', '3']);
    expectStatus(r, 409);
    const counter = await post('/admin/bookings', {
      scheduleId: night._id, travelDate: date, paymentMethod: 'cash',
      contact: { name: 'Walk In', phone: '9876500011' },
      passengers: [{ name: 'Walk In', age: 30, gender: 'male', seatNo: '1' }],
    });
    expectStatus(counter, 409);
    const adminMap = (await call('GET', `/admin/schedules/${night._id}/seats?date=${date}`, { token: T })).body.data;
    expect(adminMap.held.join() === '1,2' && adminMap.available === 28, 'admin seat map shows held');
    return '409 / 409';
  });

  await test('A changes the selection: old hold replaced, seats freed for B', async () => {
    const r = await hold(A, ['5']);
    expectStatus(r, 200);
    const mine = (await call('GET', `/customer/seat-holds?scheduleId=${night._id}&travelDate=${date}`, { token: A.token })).body.data.hold;
    expect(mine.seats.join() === '5', 'hold replaced');
    expectStatus(await hold(B, ['1', '2']), 200);
    return 'A: 5, B: 1,2';
  });

  await test('Booked seats show as booked; Ladies flag for women', async () => {
    const counter = await post('/admin/bookings', {
      scheduleId: night._id, travelDate: date, paymentMethod: 'cash',
      contact: { name: 'Asha', phone: '9876500012' },
      passengers: [{ name: 'Asha', age: 28, gender: 'female', seatNo: '10' }, { name: 'Ravi', age: 30, gender: 'male', seatNo: '11' }],
    });
    expectStatus(counter, 201);
    const m = (await call('GET', `/public/trips/${night._id}/seats?date=${date}`)).body.data;
    const seat = (no) => m.decks.flatMap((d) => d.seats).find((x) => x.seatNo === no);
    expect(seat('10').status === 'booked' && seat('10').ladies === true, 'ladies seat');
    expect(seat('11').status === 'booked' && seat('11').ladies === false, 'male seat');
    expectStatus(await hold(A, ['10']), 409);
    return 'seat 10 ladies';
  });

  await test('Expired holds do not block anyone', async () => {
    await SeatHold.updateMany({ user: B.user._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const m = (await call('GET', `/public/trips/${night._id}/seats?date=${date}`)).body.data;
    expect(m.decks[0].seats.find((x) => x.seatNo === '1').status === 'available', 'expired hold ignored');
    expectStatus(await hold(A, ['1']), 200);
    return 'seat 1 free again';
  });

  await test('Releasing a hold frees the seats', async () => {
    const r = await call('DELETE', `/customer/seat-holds?scheduleId=${night._id}&travelDate=${date}`, { token: A.token });
    expectStatus(r, 200);
    expect(r.body.data.released === 1, `released ${r.body.data.released}`);
    const bad = await call('DELETE', '/customer/seat-holds?scheduleId=x&travelDate=y', { token: A.token });
    expectStatus(bad, 400);
    return 'released';
  });

  server.close();
}

async function cleanup() {
  const bookingIds = await Booking.find({ schedule: { $in: ids.schedules } }).distinct('_id');
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Notification.deleteMany({ booking: { $in: bookingIds } });
  await Seat.deleteMany({ schedule: { $in: ids.schedules } });
  await SeatHold.deleteMany({ schedule: { $in: ids.schedules } });
  await Booking.deleteMany({ _id: { $in: bookingIds } });
  await Schedule.deleteMany({ _id: { $in: ids.schedules } });
  await Route.deleteMany({ _id: ids.route });
  await Bus.deleteMany({ _id: { $in: ids.buses } });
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
