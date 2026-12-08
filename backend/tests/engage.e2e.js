/**
 * Customer app Part E: Send Feedback, Raise Request (tickets + replies), trip ratings & reviews, Refer & Earn.
 * E2E against the REAL MongoDB; everything created is removed at the end.
 *
 * Run:  npm run test:engage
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
    firstName: first, lastName: tag, email: `lazybus.engage.${tag}.${RUN.toLowerCase()}@example.com`,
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

async function main() {
  await connectDB(mongoose);
  await Promise.all([Feedback.syncIndexes(), Rating.syncIndexes(), Referral.syncIndexes(), User.syncIndexes(), Notification.syncIndexes()]);
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running engage E2E (run ${RUN}) against ${BASE}\n`);

  const admin = await makeUser('admin', 'admin');
  const A = await makeUser('custa', 'customer', 'Prince');
  const B = await makeUser('custb', 'customer', 'Rahul');
  const C = await makeUser('custc', 'customer', 'Anjali');

  // Trip with a booking for A (to rate) — dates moved to the past after booking.
  const date = addDays(todayIST(), 4);
  const op = (await admin.post('/admin/operators', { name: `Eng Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await admin.post('/admin/buses', { operator: op._id, name: 'Eng Coach', regNo: `EG ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 20 })).body.data.item; ids.bus = bus._id;
  const route = (await admin.post('/admin/routes', { code: `ENG-${RUN.slice(-5)}`, fromCity: `Efrom${RUN}`, toCity: `Eto${RUN}`, distanceKm: 200, durationMinutes: 240 })).body.data.item; ids.route = route._id;
  const sch = (await admin.post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 800 })).body.data.item; ids.schedule = sch._id;
  const bookFor = async (who, seat) => {
    const r = await admin.post('/admin/bookings', {
      scheduleId: sch._id, travelDate: date, paymentMethod: 'cash', contact: { name: who.user.firstName, phone: '9876543210' },
      passengers: [{ name: `${who.user.firstName} Test`, age: 25, gender: 'male', seatNo: seat }],
    });
    const id = r.body?.data?.item?._id || r.body?.data?.booking?._id;
    if (!id) throw new Error(`counter booking failed: ${JSON.stringify(r.body)}`);
    await Booking.updateOne({ _id: id }, { $set: { user: who.user._id } });
    return id;
  };
  const toPast = (id) => Booking.updateOne({ _id: id }, { $set: { travelDate: addDays(todayIST(), -2), departureAt: new Date(Date.now() - 2 * 86400 * 1000) } });
  const aBooking = await bookFor(A, '1');

  await test('Send Feedback: saved with app rating, bad input rejected', async () => {
    const r = await A.post('/customer/feedback', { message: 'Booking was quick and easy.', appRating: 5 });
    expectStatus(r, 201);
    expect(r.body.data.feedback.kind === 'feedback' && r.body.data.feedback.appRating === 5, JSON.stringify(r.body.data));
    expectStatus(await A.post('/customer/feedback', { message: 'ok' }), 400);
    expectStatus(await A.post('/customer/feedback', { message: 'Nice app overall', appRating: 9 }), 400);
    expectStatus(await call('POST', '/customer/feedback', { body: { message: 'No login here' } }), 401);
    const inbox = (await admin.get('/admin/support?kind=feedback&search=quick and easy')).body.data;
    expect(inbox.items.some((f) => f.customer?.name === 'Prince custa'), 'admin sees feedback');
    return 'admin inbox has it';
  });

  let ticket;
  await test('Raise Request: ticket, own booking only, admin alert', async () => {
    const other = await bookFor(B, '2');
    expectStatus(await A.post('/customer/support-requests', { category: 'refund', subject: 'Refund not received', message: 'I cancelled but no refund yet.', bookingId: other }), 400);
    const r = await A.post('/customer/support-requests', { category: 'refund', subject: `Refund not received ${RUN}`, message: 'I cancelled but no refund yet.', bookingId: aBooking });
    expectStatus(r, 201);
    ticket = r.body.data.request;
    expect(/^SR-[A-Z0-9]{6}$/.test(ticket.ticketNo) && ticket.status === 'open', JSON.stringify(ticket));
    expectStatus(await A.post('/customer/support-requests', { category: 'nope', subject: 'Something', message: 'Something long enough' }), 400);
    expect(await Notification.exists({ kind: 'alert', type: 'support_request', title: new RegExp(ticket.ticketNo) }), 'admin alert');
    const mine = (await A.get('/customer/support-requests')).body.data.items;
    expect(mine.length === 1 && mine[0].booking.bookingNo, 'listed with booking no');
    expectStatus(await B.get(`/customer/support-requests/${ticket._id}`), 404);
    return ticket.ticketNo;
  });

  await test('Request conversation: admin reply, resolve, customer reopens, closed stays closed', async () => {
    const rep = await admin.post(`/admin/support/${ticket._id}/reply`, { message: 'Refund was sent today, please check in 3 days.' });
    expectStatus(rep, 200);
    expect(rep.body.data.item.status === 'in_progress' && rep.body.data.item.replies[0].by.name, 'in progress');
    let feed = (await A.get('/customer/notifications?tab=update')).body.data.items;
    expect(feed.some((n) => n.type === 'support_update' && n.title.includes(ticket.ticketNo)), 'customer told about reply');
    expectStatus(await admin.patch(`/admin/support/${ticket._id}`, { status: 'resolved' }), 200);
    const back = await A.post(`/customer/support-requests/${ticket._id}/reply`, { message: 'Still not received.' });
    expectStatus(back, 200);
    expect(back.body.data.request.status === 'open' && back.body.data.request.replies.length === 2, 'reopened');
    expect(!('by' in back.body.data.request.replies[0]), 'customer view hides admin identity');
    expectStatus(await admin.patch(`/admin/support/${ticket._id}`, { status: 'closed' }), 200);
    expectStatus(await A.post(`/customer/support-requests/${ticket._id}/reply`, { message: 'Hello?' }), 400);
    const sum = (await admin.get('/admin/support')).body.data.summary;
    expect(typeof sum.open === 'number' && sum.closed >= 1, JSON.stringify(sum));
    feed = (await A.get('/customer/notifications?tab=update')).body.data.items;
    expect(feed.filter((n) => n.type === 'support_update').length >= 3, 'reply + resolved + closed messages');
    return 'open → in_progress → resolved → open → closed';
  });

  await test('Rating: only after the trip, own booking, update keeps one', async () => {
    expectStatus(await A.post(`/customer/bookings/${aBooking}/rating`, { rating: 5 }), 400); // trip not done yet
    let pre = (await A.get(`/customer/bookings/${aBooking}/rating`)).body.data;
    expect(pre.canRate === false && pre.rating === null, 'cannot rate yet');
    await toPast(aBooking);
    pre = (await A.get(`/customer/bookings/${aBooking}/rating`)).body.data;
    expect(pre.canRate === true, 'can rate now');
    expectStatus(await B.post(`/customer/bookings/${aBooking}/rating`, { rating: 1 }), 404);
    expectStatus(await A.post(`/customer/bookings/${aBooking}/rating`, { rating: 6 }), 400);
    expectStatus(await A.post(`/customer/bookings/${aBooking}/rating`, { rating: 4, tags: ['teleport'] }), 400);
    const r = await A.post(`/customer/bookings/${aBooking}/rating`, { rating: 3, comment: 'Okay trip', tags: ['on_time'] });
    expectStatus(r, 200);
    const u = await A.post(`/customer/bookings/${aBooking}/rating`, { rating: 5, comment: 'Great trip, clean bus!', tags: ['clean_bus', 'on_time'] });
    expectStatus(u, 200);
    expect(u.body.data.rating.rating === 5 && u.body.data.rating.reviewerName === 'Prince c.', JSON.stringify(u.body.data.rating));
    expect((await Rating.countDocuments({ booking: aBooking })) === 1, 'one rating per booking');
    const card = (await A.get('/customer/bookings?view=completed')).body.data.items.find((x) => x._id === aBooking);
    expect(card && card.myRating === 5 && card.canRate === true, JSON.stringify(card));
    return '5★ "Great trip"';
  });

  await test('Ratings shown on search cards, Bus Details and reviews list; admin can hide', async () => {
    const bBooking = await Booking.findOne({ schedule: sch._id, user: B.user._id }).select('_id').lean();
    await toPast(bBooking._id);
    expectStatus(await B.post(`/customer/bookings/${bBooking._id}/rating`, { rating: 2 }), 200); // no comment: counts, not listed
    const search = await call('GET', `/public/trips?from=${encodeURIComponent(`Efrom${RUN}`)}&to=${encodeURIComponent(`Eto${RUN}`)}&date=${date}`);
    expectStatus(search, 200);
    const c = search.body.data.items.find((x) => x.scheduleId === sch._id);
    expect(c && c.rating === 3.5 && c.ratingCount === 2, JSON.stringify(c && { rating: c.rating, n: c.ratingCount }));
    const d = (await call('GET', `/public/trips/${sch._id}?date=${date}`)).body.data;
    expect(d.ratings.average === 3.5 && d.ratings.count === 2 && d.ratings.breakdown[5] === 1 && d.ratings.percent[2] === 50, JSON.stringify(d.ratings));
    expect(d.ratings.reviews.length === 1 && d.ratings.reviews[0].comment.startsWith('Great'), 'only reviews with text');
    const all = (await call('GET', `/public/trips/${sch._id}/reviews?stars=2`)).body.data;
    expect(all.items.length === 1 && all.summary.count === 2, JSON.stringify(all.summary));
    expectStatus(await call('GET', `/public/trips/${sch._id}/reviews?stars=9`), 400);
    const list = (await admin.get(`/admin/ratings?search=${encodeURIComponent('Great trip')}`)).body.data.items;
    const mine = list.find((x) => String(x.booking._id) === String(aBooking));
    expect(mine, 'admin sees rating');
    expectStatus(await admin.patch(`/admin/ratings/${mine._id}`, { status: 'hidden' }), 200);
    const after = (await call('GET', `/public/trips/${sch._id}?date=${date}`)).body.data.ratings;
    expect(after.count === 1 && after.average === 2 && after.reviews.length === 0, JSON.stringify(after));
    return '3.5★ (2) → hidden → 2★ (1)';
  });

  await test('Refer & Earn: code, friend applies once, guards', async () => {
    const s = (await C.get('/customer/referral')).body.data;
    expect(/^ANJAL[A-Z0-9]{4}$/.test(s.code) && s.link.endsWith(`ref=${s.code}`) && s.rewardPerReferral === 100, JSON.stringify(s));
    expect((await C.get('/customer/referral')).body.data.code === s.code, 'code is stable');
    expectStatus(await C.post('/customer/referral/apply', { code: s.code }), 400); // own code
    expectStatus(await C.post('/customer/referral/apply', { code: 'NOSUCH99' }), 400);
    // A already travelled: too late for a code.
    const aSum = (await A.get('/customer/referral')).body.data;
    expect(aSum.canApplyCode === false && /first trip/.test(aSum.applyBlockedReason), aSum.applyBlockedReason);
    expectStatus(await A.post('/customer/referral/apply', { code: s.code }), 400);
    // A fresh friend D (no trips) joins with C's code.
    const D = await makeUser('custd', 'customer', 'Rohit');
    const ok = await D.post('/customer/referral/apply', { code: s.code.toLowerCase() });
    expectStatus(ok, 200);
    expect(ok.body.data.referredBy.name === 'Anjali c.' && ok.body.data.canApplyCode === false, JSON.stringify(ok.body.data.referredBy));
    expectStatus(await D.post('/customer/referral/apply', { code: s.code }), 400);
    const cSum = (await C.get('/customer/referral')).body.data;
    expect(cSum.stats.invited === 1 && cSum.stats.totalEarned === 0 && cSum.history[0].status === 'pending', JSON.stringify(cSum.stats));
    // C cannot use D's code back.
    const dCode = (await D.get('/customer/referral')).body.data.code;
    expectStatus(await C.post('/customer/referral/apply', { code: dCode }), 400);
    ids.D = D;
    return `${s.code} used by Rohit`;
  });

  await test('Refer & Earn: both rewarded after the friend\'s first completed trip', async () => {
    const D = ids.D;
    const dBooking = await bookFor(D, '3');
    let cSum = (await C.get('/customer/referral')).body.data;
    expect(cSum.stats.totalEarned === 0, 'not before the trip');
    await toPast(dBooking);
    cSum = (await C.get('/customer/referral')).body.data;
    expect(cSum.stats.completed === 1 && cSum.stats.totalEarned === 100 && cSum.history[0].title === 'Reward Earned', JSON.stringify(cSum.stats));
    const dSum = (await D.get('/customer/referral')).body.data;
    expect(dSum.stats.totalEarned === 100 && dSum.history[0].type === 'welcome', JSON.stringify(dSum.history));
    const n = await Notification.countDocuments({ kind: 'customer', type: 'referral_reward', user: { $in: [C.user._id, D.user._id] } });
    expect(n === 2, `reward messages ${n}`);
    expect((await C.get('/customer/referral')).body.data.stats.totalEarned === 100, 'rewarded once');
    expect((await Notification.countDocuments({ type: 'referral_reward', user: C.user._id })) === 1, 'one message');
    return '₹100 each';
  });

  server.close();
}

async function cleanup() {
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  await Payment.deleteMany({ booking: { $in: bookingIds } });
  await Rating.deleteMany({ $or: [{ booking: { $in: bookingIds } }, { user: { $in: userIds } }] });
  const feedbackIds = (await Feedback.find({ user: { $in: userIds } }).distinct('_id')).map(String);
  await Feedback.deleteMany({ user: { $in: userIds } });
  await Referral.deleteMany({ $or: [{ referrer: { $in: userIds } }, { referee: { $in: userIds } }] });
  await Notification.deleteMany({ $or: [{ booking: { $in: bookingIds } }, { user: { $in: userIds } }, { type: 'support_request', link: { $in: feedbackIds.map((id) => `/admin/support?id=${id}`) } }] });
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
