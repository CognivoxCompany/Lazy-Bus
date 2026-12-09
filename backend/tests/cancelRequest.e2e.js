/**
 * Cancel requests: customer asks → admin approves (cancel + Razorpay refund) or rejects; withdraw; cut-off.
 * Razorpay's refund call is replaced by a fake. E2E against the REAL MongoDB; everything created is removed.
 *
 * Run:  npm run test:cancel
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';
process.env.RAZORPAY_KEY_ID = 'rzp_test_e2e';
process.env.RAZORPAY_KEY_SECRET = 'e2e_secret_not_real';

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
const payments = require('../src/services/payment.service');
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
    firstName: first, lastName: tag, email: `lazybus.cancel.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active',
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  const as = {
    get: (url) => call('GET', url, { token }),
    post: (url, body) => call('POST', url, { token, body }),
    patch: (url, body) => call('PATCH', url, { token, body }),
    del: (url) => call('DELETE', url, { token }),
  };
  return { user: u, token, ...as };
}



// Fake Razorpay refunds: remember what was asked.
const refunds = [];
payments.refund = async (paymentId, amount, notes) => {
  refunds.push({ paymentId, amount, notes });
  return { id: `rfnd_E2E${RUN}${refunds.length}` };
};

async function main() {
  await connectDB(mongoose);
  await Booking.syncIndexes();
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running cancel request E2E (run ${RUN}) against ${BASE}\n`);

  const admin = await makeUser('admin', 'admin', 'Admin');
  const C = await makeUser('c1', 'customer', 'Ravi');
  const op = (await admin.post('/admin/operators', { name: `Cancel Travels ${RUN}` })).body.data.item; ids.op = op._id;
  const bus = (await admin.post('/admin/buses', { operator: op._id, name: 'Cancel Coach', regNo: `CN ${RUN.slice(-6)}`, type: 'AC Sleeper', totalSeats: 20 })).body.data.item; ids.bus = bus._id;
  const route = (await admin.post('/admin/routes', { code: `CAN-${RUN.slice(-5)}`, fromCity: `Cfrom${RUN}`, toCity: `Cto${RUN}`, distanceKm: 200, durationMinutes: 240 })).body.data.item; ids.route = route._id;
  const sch = (await admin.post('/admin/schedules', { route: route._id, bus: bus._id, departureTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: 1000 })).body.data.item; ids.schedule = sch._id;
  const date = addDays(todayIST(), 3);
  let seat = 0;
  // A paid online booking of customer C (made at the counter, then turned into an online Razorpay payment).
  const onlineBooking = async () => {
    seat += 1;
    const r = await admin.post('/admin/bookings', {
      scheduleId: sch._id, travelDate: date, paymentMethod: 'upi', contact: { name: 'Ravi', phone: '9876543210' },
      passengers: [{ name: 'Ravi Test', age: 30, gender: 'male', seatNo: String(seat) }],
    });
    const id = r.body?.data?.item?._id || r.body?.data?.booking?._id;
    if (!id) throw new Error(`booking failed: ${JSON.stringify(r.body)}`);
    await Booking.updateOne({ _id: id }, { $set: { user: C.user._id, channel: 'online' } });
    await Payment.updateOne({ booking: id, kind: 'payment' }, { $set: { reference: `pay_E2E${RUN}${seat}` } });
    return Booking.findById(id).lean();
  };

  const b1 = await onlineBooking();
  const expected = b1.fare.total - b1.fare.convenienceFee;

  await test('Customer asks to cancel: ticket stays confirmed, request pending, admin alerted', async () => {
    const r = await C.post(`/customer/bookings/${b1._id}/cancel`, { reason: 'Plan changed' });
    expectStatus(r, 200);
    const b = await Booking.findById(b1._id).lean();
    expect(b.status === 'confirmed' && b.cancelRequest.status === 'pending', JSON.stringify(b.cancelRequest));
    expect(b.cancelRequest.refundEstimate === expected, `estimate ${b.cancelRequest.refundEstimate} != ${expected}`);
    expect(await Notification.exists({ type: 'cancel_request', booking: b1._id }), 'admin alert');
    expect(await Notification.exists({ type: 'cancel_requested', user: C.user._id }), 'customer message');
    expect(r.body.data.booking.cancelRequest.status === 'pending' && r.body.data.booking.actions.canCancel === false, 'ticket shows pending');
    return r.body.message;
  });

  await test('Second request while one is open → 409', async () => {
    expectStatus(await C.post(`/customer/bookings/${b1._id}/cancel`, { reason: 'Again' }), 409);
  });

  await test('My Bookings card shows the pending request and hides Cancel', async () => {
    const r = await C.get('/customer/bookings?view=upcoming');
    const card = r.body.data.items.find((x) => String(x._id) === String(b1._id));
    expect(card && card.cancelRequest?.status === 'pending' && card.canCancel === false, JSON.stringify(card));
  });

  await test('Another customer cannot touch it; admin sees it in the pending list', async () => {
    const O = await makeUser('c2', 'customer', 'Other');
    expectStatus(await O.post(`/customer/bookings/${b1._id}/cancel`, { reason: 'Not mine' }), 404);
    expectStatus(await C.get('/admin/cancel-requests'), 403);
    const r = await admin.get(`/admin/cancel-requests?status=pending&search=${b1.bookingNo}`);
    expectStatus(r, 200);
    expect(r.body.data.items.length === 1 && r.body.data.items[0].request.reason === 'Plan changed' && r.body.data.counts.pending >= 1, JSON.stringify(r.body.data).slice(0, 300));
  });

  await test('Reject needs a reason; rejected → ticket stays, customer told, can ask again', async () => {
    expectStatus(await admin.post(`/admin/cancel-requests/${b1._id}/reject`, {}), 400);
    expectStatus(await admin.post(`/admin/cancel-requests/${b1._id}/reject`, { note: 'Bus already full for return, please travel' }), 200);
    const b = await Booking.findById(b1._id).lean();
    expect(b.status === 'confirmed' && b.cancelRequest.status === 'rejected' && String(b.cancelRequest.decidedBy) === String(admin.user._id), 'rejected');
    expect(await Notification.exists({ type: 'cancel_rejected', user: C.user._id }), 'customer told');
    expectStatus(await admin.post(`/admin/cancel-requests/${b1._id}/reject`, { note: 'twice please' }), 400);
    expect(refunds.length === 0, 'no refund on reject');
  });

  await test('Ask again, withdraw, ask again', async () => {
    expectStatus(await C.post(`/customer/bookings/${b1._id}/cancel`, { reason: 'Really cannot go' }), 200);
    expectStatus(await C.del(`/customer/bookings/${b1._id}/cancel-request`), 200);
    expect((await Booking.findById(b1._id).lean()).cancelRequest.status === 'withdrawn', 'withdrawn');
    expectStatus(await C.del(`/customer/bookings/${b1._id}/cancel-request`), 400);
    expectStatus(await C.post(`/customer/bookings/${b1._id}/cancel`, { reason: 'Really cannot go' }), 200);
  });

  await test('Approve: refund more than paid is refused and nothing changes', async () => {
    expectStatus(await admin.post(`/admin/cancel-requests/${b1._id}/approve`, { refundAmount: b1.fare.total + 1 }), 400);
    const b = await Booking.findById(b1._id).lean();
    expect(b.status === 'confirmed' && b.cancelRequest.status === 'pending' && refunds.length === 0, 'unchanged');
  });

  await test('Approve: booking cancelled, seat freed, online refund sent to Razorpay', async () => {
    const r = await admin.post(`/admin/cancel-requests/${b1._id}/approve`, { note: 'Refund started' });
    expectStatus(r, 200);
    const b = await Booking.findById(b1._id).lean();
    expect(b.status === 'cancelled' && b.cancelRequest.status === 'approved' && b.cancelRequest.note === 'Refund started', JSON.stringify(b.cancelRequest));
    expect(refunds.length === 1 && refunds[0].paymentId === `pay_E2E${RUN}1` && refunds[0].amount === expected, JSON.stringify(refunds));
    expect(b.cancellation.refundAmount === expected && b.cancellation.refundReference === `rfnd_E2E${RUN}1`, 'cancellation');
    expect(b.paymentStatus !== 'paid', b.paymentStatus);
    expect(!(await Seat.exists({ booking: b1._id })), 'seat freed');
    expect(await Payment.exists({ booking: b1._id, kind: 'refund', amount: expected }), 'refund in ledger');
    expect(await Notification.exists({ type: 'booking_cancelled', user: C.user._id }), 'customer told');
    expectStatus(await admin.post(`/admin/cancel-requests/${b1._id}/approve`, {}), 400);
    expect(refunds.length === 1, 'no second refund');
    return r.body.message;
  });

  await test('Approve with a changed refund amount', async () => {
    const b2 = await onlineBooking();
    expectStatus(await C.post(`/customer/bookings/${b2._id}/cancel`, { reason: 'Changed' }), 200);
    expectStatus(await admin.post(`/admin/cancel-requests/${b2._id}/approve`, { refundAmount: 250 }), 200);
    const b = await Booking.findById(b2._id).lean();
    expect(b.cancellation.refundAmount === 250 && b.paymentStatus === 'partially_refunded' && refunds.at(-1).amount === 250, JSON.stringify(b.cancellation));
  });

  await test('After the cut-off the customer cannot ask', async () => {
    const b3 = await onlineBooking();
    await Booking.updateOne({ _id: b3._id }, { $set: { departureAt: new Date(Date.now() + 60 * 60 * 1000) } });
    const r = await C.post(`/customer/bookings/${b3._id}/cancel`, { reason: 'Late' });
    expectStatus(r, 400);
    return r.body.message;
  });

  await test('Admin cancelling directly also closes an open request', async () => {
    const b4 = await onlineBooking();
    expectStatus(await C.post(`/customer/bookings/${b4._id}/cancel`, { reason: 'Direct' }), 200);
    expectStatus(await admin.post(`/admin/bookings/${b4._id}/cancel`, { reason: 'Handled at counter' }), 200);
    const b = await Booking.findById(b4._id).lean();
    expect(b.status === 'cancelled' && b.cancelRequest.status === 'approved', JSON.stringify(b.cancelRequest));
  });

  server.close();
}

async function cleanup() {
  const bookingIds = await Booking.find({ schedule: ids.schedule }).distinct('_id');
  await Payment.deleteMany({ booking: { $in: bookingIds } });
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
