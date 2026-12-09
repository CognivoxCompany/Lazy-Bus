/**
 * Customer online booking: quote with coupon → checkout (seats reserved) → Razorpay verify → ticket.
 * Razorpay's network calls are replaced by fakes; signatures are checked for real with a test secret.
 * E2E against the REAL MongoDB; everything created is removed at the end.
 *
 * Run:  npm run test:checkout
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';
process.env.RAZORPAY_KEY_ID = 'rzp_test_e2e';
process.env.RAZORPAY_KEY_SECRET = 'e2e_secret_not_real';
process.env.RAZORPAY_WEBHOOK_SECRET = 'e2e_webhook_secret_not_real';

const crypto = require('crypto');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');
const payments = require('../src/services/payment.service');
const ApiError = require('../src/utils/ApiError');
const checkoutService = require('../src/services/checkout.service');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Operator = require('../src/models/Operator');
const Bus = require('../src/models/Bus');
const Route = require('../src/models/Route');
const Schedule = require('../src/models/Schedule');
const Booking = require('../src/models/Booking');
const Seat = require('../src/models/Seat');
const SeatHold = require('../src/models/SeatHold');
const Checkout = require('../src/models/Checkout');
const Payment = require('../src/models/Payment');
const Coupon = require('../src/models/Coupon');
const Notification = require('../src/models/Notification');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
const ids = {};
let BASE;

// Fake Razorpay: orders get ids, payments are "captured" for whatever the test says.
let orderSeq = 0;
const captured = new Map(); // paymentId -> { orderId, amountPaise, method }
payments.createOrder = async ({ amount }) => ({ id: `order_E2E${RUN}${++orderSeq}`, amount: Math.round(amount * 100), currency: 'INR' });
payments.confirmPayment = async (paymentId, { orderId, amount }) => {
  const p = captured.get(paymentId);
  if (!p || p.orderId !== orderId) throw ApiError.badRequest('This payment belongs to a different order.');
  if (p.amountPaise !== Math.round(amount * 100)) throw ApiError.badRequest('Paid amount does not match the booking amount.');
  return { id: paymentId, method: p.method };
};
const sign = (orderId, paymentId) => crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');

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
    firstName: 'Pay', lastName: tag, email: `lazybus.checkout.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active',
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await Promise.all([SeatHold.syncIndexes(), Checkout.syncIndexes()]);
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running checkout E2E (run ${RUN}) against ${BASE}\n`);

  const T = (await makeUser('admin', 'admin')).token;
  const A = await makeUser('custa', 'customer');
  const B = await makeUser('custb', 'customer');
  const post = (url, body) => call('POST', url, { token: T, body });
  const date = addDays(todayIST(), 3);

  const op = (await post('/admin/operators', { name: `Pay Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await post('/admin/buses', { operator: op._id, name: 'Pay Coach', regNo: `PY ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 20 })).body.data.item; ids.bus = bus._id;
  const route = (await post('/admin/routes', {
    code: `PAY-${RUN.slice(-5)}`, fromCity: `Pfrom${RUN}`, toCity: `Pto${RUN}`, distanceKm: 200, durationMinutes: 240,
    stops: [{ name: 'Main Stand', type: 'boarding', offsetMinutes: 0 }, { name: 'City Gate', type: 'boarding', offsetMinutes: 15 }, { name: 'Last Stop', type: 'dropping', offsetMinutes: 240 }],
  })).body.data.item; ids.route = route._id;
  const sch = (await post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 1000 })).body.data.item; ids.schedule = sch._id;
  ids.coupon = `PAY${RUN.slice(-6)}`;
  await Coupon.create({ code: ids.coupon, name: 'Pay test', discountType: 'flat', discountValue: 100 });

  const hold = (who, seats) => call('POST', '/customer/seat-holds', { token: who.token, body: { scheduleId: sch._id, travelDate: date, seats } });
  const body = (seats, extra = {}) => ({
    scheduleId: sch._id, travelDate: date, paymentMethod: 'upi', boardingPoint: 'City Gate',
    contact: { phone: '9876501234', email: '' },
    passengers: seats.map((s, i) => ({ name: i ? 'Rohit Kumar' : 'Prince Raj', age: 23 + i, gender: 'male', seatNo: s })),
    ...extra,
  });

  await test('Quote: fare for chosen seats, with and without coupon', async () => {
    const plain = await call('POST', '/customer/bookings/quote', { token: A.token, body: { scheduleId: sch._id, travelDate: date, seats: ['1', '2'] } });
    expectStatus(plain, 200);
    expect(plain.body.data.fare.seatTotal === 2000 && plain.body.data.fare.discount === 0, 'plain fare');
    const c = await call('POST', '/customer/bookings/quote', { token: A.token, body: { scheduleId: sch._id, travelDate: date, seats: ['1', '2'], couponCode: ids.coupon.toLowerCase() } });
    expectStatus(c, 200);
    expect(c.body.data.fare.discount === 100 && c.body.data.fare.total < plain.body.data.fare.total, 'coupon fare');
    expect(!('coupon' in c.body.data.fare) && c.body.data.coupon.code === ids.coupon, 'coupon shape');
    const bad = await call('POST', '/customer/bookings/quote', { token: A.token, body: { scheduleId: sch._id, travelDate: date, seats: ['1'], couponCode: 'NOPE123' } });
    expectStatus(bad, 400);
    return `₹${plain.body.data.fare.total} → ₹${c.body.data.fare.total}`;
  });

  await test('Checkout needs your seat hold on exactly those seats', async () => {
    expectStatus(await call('POST', '/customer/checkouts', { token: A.token, body: body(['1', '2']) }), 400); // no hold yet
    expectStatus(await hold(A, ['1', '2']), 200);
    const wrong = await call('POST', '/customer/checkouts', { token: A.token, body: body(['1', '3']) });
    expectStatus(wrong, 400);
    const badGst = await call('POST', '/customer/checkouts', { token: A.token, body: body(['1', '2'], { gstInvoice: true, gstDetails: { gstin: 'ABC' } }) });
    expectStatus(badGst, 400);
    const cash = await call('POST', '/customer/checkouts', { token: A.token, body: body(['1', '2'], { paymentMethod: 'cash' }) });
    expectStatus(cash, 400);
    return '400 x 4';
  });

  let co; let pay;
  await test('Checkout reserves seats, uses coupon, returns Razorpay order details', async () => {
    const r = await call('POST', '/customer/checkouts', {
      token: A.token,
      body: body(['1', '2'], { couponCode: ids.coupon, whatsappUpdates: true, gstInvoice: true, gstDetails: { gstin: '29abcde1234f1z5', businessName: 'Raj Traders' } }),
    });
    expectStatus(r, 201);
    co = r.body.data.checkout; pay = r.body.data.payment;
    expect(co.status === 'pending' && co.boardingPoint === 'City Gate' && co.droppingPoint === 'Last Stop', 'checkout');
    expect(pay.provider === 'razorpay' && pay.keyId === 'rzp_test_e2e' && pay.orderId.startsWith('order_') && pay.amount === Math.round(co.fare.total * 100), 'payment');
    expect(pay.prefill.name === 'Prince Raj' && pay.prefill.email === A.user.email, 'prefill');
    const seats = await Seat.find({ schedule: sch._id, travelDate: date }).lean();
    expect(seats.length === 2 && seats.every((s) => String(s.booking) === String(co._id)), 'seats reserved');
    expect(!(await SeatHold.exists({ user: A.user._id })), 'hold cleared');
    expect((await Coupon.findOne({ code: ids.coupon }).lean()).usedCount === 1, 'coupon used');
    const m = (await call('GET', `/public/trips/${sch._id}/seats?date=${date}`)).body.data;
    expect(m.decks[0].seats.find((x) => x.seatNo === '1').status === 'booked', 'seat shows booked');
    return `₹${co.fare.total}, ${pay.orderId}`;
  });

  await test('Another customer cannot see or pay this checkout', async () => {
    expectStatus(await call('GET', `/customer/checkouts/${co._id}`, { token: B.token }), 404);
    const r = await call('POST', `/customer/checkouts/${co._id}/verify-payment`, { token: B.token, body: { razorpay_order_id: pay.orderId, razorpay_payment_id: 'pay_X1', razorpay_signature: sign(pay.orderId, 'pay_X1') } });
    expectStatus(r, 404);
    return '404';
  });

  await test('Wrong signature / wrong order / wrong amount are refused', async () => {
    const payId = `pay_A${RUN}`;
    captured.set(payId, { orderId: pay.orderId, amountPaise: pay.amount - 100, method: 'upi' });
    const badSig = await call('POST', `/customer/checkouts/${co._id}/verify-payment`, { token: A.token, body: { razorpay_order_id: pay.orderId, razorpay_payment_id: payId, razorpay_signature: 'a'.repeat(64) } });
    expectStatus(badSig, 400);
    const otherOrder = await call('POST', `/customer/checkouts/${co._id}/verify-payment`, { token: A.token, body: { razorpay_order_id: 'order_OTHER1', razorpay_payment_id: payId, razorpay_signature: sign('order_OTHER1', payId) } });
    expectStatus(otherOrder, 400);
    const lowAmount = await call('POST', `/customer/checkouts/${co._id}/verify-payment`, { token: A.token, body: { razorpay_order_id: pay.orderId, razorpay_payment_id: payId, razorpay_signature: sign(pay.orderId, payId) } });
    expectStatus(lowAmount, 400);
    expect(!(await Booking.exists({ _id: co._id })), 'no booking created');
    return '400 x 3';
  });

  let booking;
  await test('Valid payment confirms the booking (same id), ledger row, ticket with QR', async () => {
    const payId = `pay_OK${RUN}`;
    captured.set(payId, { orderId: pay.orderId, amountPaise: pay.amount, method: 'upi' });
    const r = await call('POST', `/customer/checkouts/${co._id}/verify-payment`, { token: A.token, body: { razorpay_order_id: pay.orderId, razorpay_payment_id: payId, razorpay_signature: sign(pay.orderId, payId) } });
    expectStatus(r, 200);
    booking = r.body.data.booking;
    expect(String(booking._id) === String(co._id) && booking.status === 'confirmed' && booking.paymentStatus === 'paid', 'booking');
    expect(booking.boarding.name === 'City Gate' && booking.boarding.time === '21:15' && booking.dropping.time === '01:00', 'points');
    expect(booking.arrivalDate === addDays(date, 1), 'arrival next day');
    expect(booking.ticket.qrData.startsWith(`LAZYBUS|${booking.bookingNo}|${booking.pnr}|`), 'qr');
    expect(booking.ticket.instructions.length === 4 && booking.whatsappUpdates && booking.gstDetails.gstin === '29ABCDE1234F1Z5', 'extras');
    const db = await Booking.findById(co._id).lean();
    expect(db.channel === 'online' && String(db.user) === String(A.user._id), 'db booking');
    const p = await Payment.find({ booking: co._id }).lean();
    expect(p.length === 1 && p[0].reference === payId && p[0].amount === co.fare.total, 'payment row');
    const again = await call('POST', `/customer/checkouts/${co._id}/verify-payment`, { token: A.token, body: { razorpay_order_id: pay.orderId, razorpay_payment_id: payId, razorpay_signature: sign(pay.orderId, payId) } });
    expectStatus(again, 200);
    expect(again.body.data.alreadyConfirmed === true && (await Payment.countDocuments({ booking: co._id })) === 1, 'idempotent');
    return `${booking.bookingNo} / PNR ${booking.pnr}`;
  });

  await test('Ticket only for its owner; admin sees the online booking', async () => {
    expectStatus(await call('GET', `/customer/bookings/${co._id}`, { token: A.token }), 200);
    expectStatus(await call('GET', `/customer/bookings/${co._id}`, { token: B.token }), 404);
    const adm = await call('GET', `/admin/bookings/${co._id}`, { token: T });
    expectStatus(adm, 200);
    expect(adm.body.data.booking?.channel === 'online' || adm.body.data.channel === 'online', 'admin view');
    return 'ok';
  });

  await test('Abandon gives seats and coupon back right away', async () => {
    expectStatus(await hold(B, ['5']), 200);
    const r = await call('POST', '/customer/checkouts', { token: B.token, body: body(['5'], { couponCode: ids.coupon }) });
    expectStatus(r, 201);
    const id = r.body.data.checkout._id;
    expect((await Coupon.findOne({ code: ids.coupon }).lean()).usedCount === 2, 'coupon taken');
    const a = await call('POST', `/customer/checkouts/${id}/abandon`, { token: B.token });
    expectStatus(a, 200);
    expect(a.body.data.checkout.status === 'abandoned', 'status');
    expect(!(await Seat.exists({ booking: id })) && (await Coupon.findOne({ code: ids.coupon }).lean()).usedCount === 1, 'released');
    expectStatus(await call('POST', `/customer/checkouts/${id}/abandon`, { token: B.token }), 400);
    return 'seat 5 free';
  });

  await test('Unpaid checkouts expire; late payment re-books if seats are still free', async () => {
    expectStatus(await hold(B, ['6']), 200);
    const r = await call('POST', '/customer/checkouts', { token: B.token, body: body(['6']) });
    const c = r.body.data.checkout; const p = r.body.data.payment;
    await Checkout.updateOne({ _id: c._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const n = await checkoutService.expireStale();
    expect(n >= 1 && (await Checkout.findById(c._id).lean()).status === 'expired' && !(await Seat.exists({ booking: c._id })), 'expired');
    const payId = `pay_LATE${RUN}`;
    captured.set(payId, { orderId: p.orderId, amountPaise: p.amount, method: 'card' });
    const v = await call('POST', `/customer/checkouts/${c._id}/verify-payment`, { token: B.token, body: { razorpay_order_id: p.orderId, razorpay_payment_id: payId, razorpay_signature: sign(p.orderId, payId) } });
    expectStatus(v, 200);
    expect(v.body.data.booking.paymentMethod === 'card' && (await Seat.exists({ booking: c._id })), 're-booked');
    return 'seat 6 confirmed late';
  });

  await test('Late payment after the seat was taken → refund_due + admin alert', async () => {
    expectStatus(await hold(B, ['7']), 200);
    const r = await call('POST', '/customer/checkouts', { token: B.token, body: body(['7']) });
    const c = r.body.data.checkout; const p = r.body.data.payment;
    await Checkout.updateOne({ _id: c._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    await checkoutService.expireStale();
    const counter = await post('/admin/bookings', { scheduleId: sch._id, travelDate: date, paymentMethod: 'cash', contact: { name: 'Walk In', phone: '9876500099' }, passengers: [{ name: 'Walk In', age: 40, gender: 'male', seatNo: '7' }] });
    expectStatus(counter, 201);
    const payId = `pay_LOST${RUN}`;
    captured.set(payId, { orderId: p.orderId, amountPaise: p.amount, method: 'upi' });
    const v = await call('POST', `/customer/checkouts/${c._id}/verify-payment`, { token: B.token, body: { razorpay_order_id: p.orderId, razorpay_payment_id: payId, razorpay_signature: sign(p.orderId, payId) } });
    expectStatus(v, 409);
    expect((await Checkout.findById(c._id).lean()).status === 'refund_due', 'refund_due');
    expect(await Notification.exists({ title: /Refund needed/, message: new RegExp(payId) }), 'admin alert');
    return 'refund flagged';
  });

  const hook = async (event, signature) => {
    const raw = JSON.stringify(event);
    const sig = signature || crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex');
    const res = await fetch(`${BASE}/payments/razorpay/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': sig }, body: raw });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const captureEvent = (orderId, paymentId) => ({ event: 'payment.captured', payload: { payment: { entity: { id: paymentId, order_id: orderId, status: 'captured' } } } });

  await test('Webhook: bad signature refused, unknown order ignored', async () => {
    expectStatus(await hook(captureEvent('order_X', 'pay_X'), 'b'.repeat(64)), 400);
    const r = await hook(captureEvent(`order_NONE${RUN}`, `pay_NONE${RUN}`));
    expectStatus(r, 200);
    expect(r.body.data.result === 'ignored', 'ignored');
    return '400 / ignored';
  });

  await test('Webhook confirms a paid checkout the app never verified; app verify after it is a no-op', async () => {
    expectStatus(await hold(B, ['8']), 200);
    const r = await call('POST', '/customer/checkouts', { token: B.token, body: body(['8']) });
    const c = r.body.data.checkout; const p = r.body.data.payment;
    const payId = `pay_HOOK${RUN}`;
    captured.set(payId, { orderId: p.orderId, amountPaise: p.amount, method: 'upi' });
    const w = await hook(captureEvent(p.orderId, payId));
    expectStatus(w, 200);
    expect(w.body.data.result === 'created', `result ${w.body.data.result}`);
    const db = await Booking.findById(c._id).lean();
    expect(db && db.status === 'confirmed' && db.paymentStatus === 'paid', 'booking confirmed');
    const notes = await Notification.countDocuments({ booking: c._id });
    const v = await call('POST', `/customer/checkouts/${c._id}/verify-payment`, { token: B.token, body: { razorpay_order_id: p.orderId, razorpay_payment_id: payId, razorpay_signature: sign(p.orderId, payId) } });
    expectStatus(v, 200);
    expect(v.body.data.alreadyConfirmed === true, 'app sees already confirmed');
    const again = await hook({ ...captureEvent(p.orderId, payId), event: 'order.paid' });
    expect(again.body.data.result === 'existing', 'repeat event');
    expect((await Payment.countDocuments({ booking: c._id })) === 1, 'one ledger row');
    expect((await Notification.countDocuments({ booking: c._id })) === notes, 'no duplicate notifications');
    return `${db.bookingNo}, ${notes} notifications once`;
  });

  await test('Webhook: amount mismatch makes no booking and alerts admins', async () => {
    expectStatus(await hold(B, ['10']), 200);
    const r = await call('POST', '/customer/checkouts', { token: B.token, body: body(['10']) });
    const c = r.body.data.checkout; const p = r.body.data.payment;
    const payId = `pay_LOW${RUN}`;
    captured.set(payId, { orderId: p.orderId, amountPaise: p.amount - 500, method: 'upi' });
    const w = await hook(captureEvent(p.orderId, payId));
    expectStatus(w, 200);
    expect(w.body.data.result === 'rejected' && !(await Booking.exists({ _id: c._id })), 'no booking');
    expect(await Notification.exists({ title: /not confirmed/, message: new RegExp(payId) }), 'admin alert');
    return 'rejected + alert';
  });

  await test('Webhook: refund.failed alerts admins', async () => {
    const w = await hook({ event: 'refund.failed', payload: { refund: { entity: { id: `rfnd_${RUN}`, payment_id: 'pay_R1', amount: 45000, notes: { booking: 'LBTEST' } } } } });
    expectStatus(w, 200);
    expect(await Notification.exists({ title: 'Razorpay refund failed', message: new RegExp(RUN) }), 'alert');
    return '₹450 alert';
  });

  await test('Maintenance mode blocks new checkouts', async () => {
    const Setting = require('../src/models/Setting');
    await Setting.updateOne({}, { $set: { maintenanceMode: true } });
    try {
      expectStatus(await hold(A, ['9']), 200);
      const r = await call('POST', '/customer/checkouts', { token: A.token, body: body(['9']) });
      expectStatus(r, 503);
    } finally {
      await Setting.updateOne({}, { $set: { maintenanceMode: false } });
    }
    return '503';
  });

  server.close();
}

async function cleanup() {
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  const checkoutIds = await Checkout.find({ schedule: ids.schedule }).distinct('_id');
  const all = [...bookingIds, ...checkoutIds];
  await Payment.deleteMany({ booking: { $in: all } });
  await Notification.deleteMany({ $or: [{ booking: { $in: all } }, { message: new RegExp(RUN) }] });
  await Seat.deleteMany({ schedule: ids.schedule });
  await SeatHold.deleteMany({ schedule: ids.schedule });
  await Checkout.deleteMany({ schedule: ids.schedule });
  await Booking.deleteMany({ _id: { $in: bookingIds } });
  await Coupon.deleteMany({ code: ids.coupon });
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
