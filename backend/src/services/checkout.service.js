const crypto = require('crypto');
const nodemailer = require('nodemailer');
const mongoose = require('mongoose');
const env = require('../config/env');
const { sendEmail } = require('../config/mail');
const Checkout = require('../models/Checkout');
const Booking = require('../models/Booking');
const Seat = require('../models/Seat');
const SeatHold = require('../models/SeatHold');
const Payment = require('../models/Payment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { getSettingsDoc } = require('./settings.service');
const { priceSchedule } = require('./pricing.service');
const { checkCoupon, reserveUse, releaseUse } = require('./coupon.service');
const { loadTrip, boardTime, pickStop, computeFare, seatTotalOf, tripSnapshot, getBooking } = require('./booking.service');
const { myHold } = require('./seatLock.service');
const inv = require('./seatInventory.service');
const { findByStops, leaveMin } = require('../utils/segment');
const { bookingAlerts, customerAlerts, couponLimitCheck, alert } = require('./notification.service');
const payments = require('./payment.service');

/* Online booking for the customer app / website: quote → checkout (seats reserved) → Razorpay → booking. */

const PAY_MINUTES = 15;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = (len) => Array.from(crypto.randomBytes(len), (b) => ALPHABET[b % ALPHABET.length]).join('');
const money = (n) => Math.round(n * 100) / 100;
const ONLINE_METHODS = ['upi', 'card', 'netbanking', 'wallet'];

function assertOnlineOpen(settings, method) {
  if (settings.maintenanceMode) throw new ApiError(503, 'Booking is paused for maintenance. Please try again shortly.', 'MAINTENANCE');
  if (!settings.razorpayEnabled) throw new ApiError(503, 'Online payment is switched off right now.', 'PAYMENT_UNAVAILABLE');
  if (method === 'upi' && !settings.upiEnabled) throw ApiError.badRequest('UPI payments are switched off right now. Choose another method.');
  if (method === 'wallet' && !settings.walletEnabled) throw ApiError.badRequest('Wallet payments are switched off right now. Choose another method.');
}

/** Price for the chosen seats, with an optional coupon (Booking Summary screen). */
async function quote(user, input) {
  const settings = await getSettingsDoc();
  const trip = await loadTrip(input.scheduleId, input.travelDate, { boarding: input.boardingPoint, dropping: input.droppingPoint });
  const seatCount = input.seats.length;
  if (seatCount > settings.maxSeatsPerBooking) throw ApiError.badRequest(`Maximum ${settings.maxSeatsPerBooking} seats per booking.`);
  const stops = {
    boarding: pickStop(trip.route, input.boardingPoint, 'boarding', trip.route.fromCity),
    dropping: pickStop(trip.route, input.droppingPoint, 'dropping', trip.route.toCity),
  };
  const price = await priceSchedule(trip.schedule, trip.route, trip.bus, trip.operator, input.travelDate, settings, stops);
  const plain = computeFare(price, input.seats, settings);
  let coupon = null;
  if (input.couponCode) {
    coupon = await checkCoupon(input.couponCode, {
      routeId: trip.route._id, seatTotal: plain.seatTotal, paymentMethod: input.paymentMethod,
      phone: input.phone || user.phone || user.contactPhone,
    });
  }
  const fare = coupon ? computeFare(price, input.seats, settings, undefined, coupon) : plain;
  const { coupon: _c, couponRule, ...shown } = fare;
  return {
    fare: shown,
    coupon: coupon && { code: coupon.coupon.code, title: coupon.coupon.name, discount: coupon.discount },
    seats: input.seats,
    boardingPoint: stops.boarding,
    droppingPoint: stops.dropping,
  };
}

const shapeCheckout = (c) => ({
  _id: c._id, status: c.status, scheduleId: c.schedule, travelDate: c.travelDate, seats: c.seats,
  passengers: c.passengers, contact: c.contact, boardingPoint: c.boardingPoint, droppingPoint: c.droppingPoint,
  fare: (({ coupon, couponRule, ...f }) => f)(c.fare), paymentMethod: c.paymentMethod, expiresAt: c.expiresAt,
  bookingId: c.status === 'paid' ? c._id : null,
});

/**
 * Passenger Details → Proceed to Payment. Needs the customer's seat hold on exactly these seats.
 * Reserves the seats (so they survive the 10-minute hold) and opens a Razorpay order.
 */
async function createCheckout(user, input) {
  const settings = await getSettingsDoc();
  assertOnlineOpen(settings, input.paymentMethod);
  const trip = await loadTrip(input.scheduleId, input.travelDate, { boarding: input.boardingPoint, dropping: input.droppingPoint });
  const { schedule, route, bus, operator } = trip;

  const seats = input.passengers.map((p) => p.seatNo.trim());
  if (new Set(seats).size !== seats.length) throw ApiError.badRequest('Each passenger needs a different seat.');
  if (seats.length > settings.maxSeatsPerBooking) throw ApiError.badRequest(`Maximum ${settings.maxSeatsPerBooking} seats per booking.`);
  const hold = await myHold(user._id, schedule._id, input.travelDate);
  if (!hold) throw ApiError.badRequest('Your seat selection has expired. Please select your seats again.');
  if ([...seats].sort().join() !== [...hold.seats].sort().join()) {
    throw ApiError.badRequest(`Passenger seats (${seats.join(', ')}) do not match your selected seats (${hold.seats.join(', ')}).`);
  }
  if (input.gstInvoice && !/^[0-9]{2}[A-Z0-9]{13}$/.test((input.gstDetails?.gstin || '').trim().toUpperCase())) {
    throw ApiError.badRequest('Enter a valid 15-character GSTIN for the GST invoice.');
  }

  const boardingPoint = pickStop(route, input.boardingPoint, 'boarding', route.fromCity);
  const droppingPoint = pickStop(route, input.droppingPoint, 'dropping', route.toCity);
  const price = await priceSchedule(schedule, route, bus, operator, input.travelDate, settings, { boarding: boardingPoint, dropping: droppingPoint });
  const contact = {
    name: (input.contact.name || input.passengers[0].name).trim(),
    phone: input.contact.phone.trim(),
    email: (input.contact.email || user.email || '').trim().toLowerCase(),
  };
  let coupon = null;
  if (input.couponCode) {
    const seatTotal = seatTotalOf(price, seats);
    coupon = await checkCoupon(input.couponCode, { routeId: route._id, seatTotal, phone: contact.phone, paymentMethod: input.paymentMethod });
  }
  const fare = computeFare(price, seats, settings, undefined, coupon);
  await inv.assertLadiesRule({
    schedule: schedule._id, travelDate: input.travelDate, seg: findByStops(route, boardingPoint, droppingPoint), bus,
    passengers: input.passengers.map((p) => ({ seatNo: p.seatNo.trim(), gender: p.gender })), settings,
  });

  const id = new mongoose.Types.ObjectId();
  try {
    await mongoose.connection.transaction(async (session) => {
      await Checkout.create([{
        _id: id, user: user._id, schedule: schedule._id, travelDate: input.travelDate, boardingPoint, droppingPoint,
        passengers: input.passengers.map((p) => ({ name: p.name.trim(), age: p.age, gender: p.gender, seatNo: p.seatNo.trim() })),
        seats, contact, fare, paymentMethod: input.paymentMethod,
        whatsappUpdates: Boolean(input.whatsappUpdates),
        gstDetails: input.gstInvoice ? { gstin: input.gstDetails.gstin.trim().toUpperCase(), businessName: (input.gstDetails.businessName || '').trim() } : {},
        expiresAt: new Date(Date.now() + PAY_MINUTES * 60 * 1000),
      }], { session });
      await inv.reserve({ schedule: schedule._id, travelDate: input.travelDate, booking: id, seats, seg: findByStops(route, boardingPoint, droppingPoint) }, session);
      await SeatHold.deleteMany({ user: user._id, schedule: schedule._id, travelDate: input.travelDate }, { session });
      if (coupon) await reserveUse(coupon.coupon._id, session);
    });
  } catch (e) {
    if (e.code === 11000) throw ApiError.conflict('One of your seats was just booked by someone else. Please select seats again.');
    throw e;
  }

  // Razorpay order (outside the transaction: it is a network call). If it fails, the seats are released again.
  let order;
  try {
    order = await payments.createOrder({
      amount: fare.total, receipt: String(id),
      notes: { checkout: String(id), route: `${route.fromCity} - ${route.toCity}`, travelDate: input.travelDate },
    });
  } catch (e) {
    await release(await Checkout.findById(id), 'abandoned');
    throw e;
  }
  await Checkout.updateOne({ _id: id }, { $set: { 'razorpay.orderId': order.id } });
  const checkout = await Checkout.findById(id).lean();
  return {
    checkout: shapeCheckout(checkout),
    // Everything the app passes to Razorpay Checkout.
    payment: {
      provider: 'razorpay', keyId: env.razorpay.keyId, orderId: order.id, amount: order.amount, currency: 'INR',
      name: settings.platformName || 'LazyBus', description: `${route.fromCity} → ${route.toCity} • ${input.travelDate}`,
      prefill: { name: contact.name, email: contact.email, contact: contact.phone },
      method: input.paymentMethod,
    },
  };
}

/** Frees a checkout's seats and coupon use. status: expired | abandoned. Safe to call twice. */
async function release(checkout, status) {
  if (!checkout || checkout.status !== 'pending') return false;
  let done = false;
  await mongoose.connection.transaction(async (session) => {
    const r = await Checkout.updateOne({ _id: checkout._id, status: 'pending' }, { $set: { status } }, { session });
    if (!r.modifiedCount) return;
    await Seat.deleteMany({ booking: checkout._id }, { session });
    if (checkout.fare?.coupon) await releaseUse(checkout.fare.coupon, session);
    done = true;
  });
  return done;
}

/** Releases every unpaid checkout past its payment window (runs every minute from server.js). */
async function expireStale() {
  const stale = await Checkout.find({ status: 'pending', expiresAt: { $lte: new Date() } }).limit(100).lean();
  let n = 0;
  for (const c of stale) if (await release(c, 'expired')) n += 1;
  return n;
}

async function ownCheckout(user, id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Checkout not found.');
  const c = await Checkout.findOne({ _id: id, user: user._id });
  if (!c) throw ApiError.notFound('Checkout not found.');
  return c;
}

async function getCheckout(user, id) {
  const c = await ownCheckout(user, id);
  if (c.status === 'pending' && c.expiresAt <= new Date()) await release(c, 'expired');
  return shapeCheckout(await Checkout.findById(c._id).lean());
}

/** Customer pressed back on the Payment screen: give the seats back now instead of waiting. */
async function abandon(user, id) {
  const c = await ownCheckout(user, id);
  if (c.status !== 'pending') throw ApiError.badRequest(`This checkout is already ${c.status}.`);
  await release(c, 'abandoned');
  return shapeCheckout(await Checkout.findById(c._id).lean());
}

/**
 * Turns a paid checkout into a confirmed Booking (same _id) inside one transaction.
 * Returns 'created' when this call made the booking, 'existing' when another call (app or webhook) already did.
 */
async function confirm(c, paymentId, method, user) {
  const stops = { boarding: c.boardingPoint, dropping: c.droppingPoint };
  const { schedule, route, bus, operator, departureAt, boardAt } = await loadTrip(c.schedule, c.travelDate, stops).catch(async () => {
    // Trip details may have changed (e.g. bus switched off) but the money is taken: book it on the stored schedule.
    const Schedule = require('../models/Schedule');
    const s = await Schedule.findById(c.schedule).populate('route').populate('bus').populate('operator');
    const { istToDate } = require('../utils/time');
    const leaves = istToDate(c.travelDate, s.departureTime);
    return { schedule: s, route: s.route, bus: s.bus, operator: s.operator, departureAt: leaves, boardAt: boardTime(s.route, leaves, stops) };
  });
  const payMethod = ONLINE_METHODS.includes(method) ? method : c.paymentMethod;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await mongoose.connection.transaction(async (session) => {
        const r = await Checkout.updateOne(
          { _id: c._id, status: { $in: ['pending', 'expired', 'abandoned'] } },
          { $set: { status: 'paid', paidAt: new Date(), 'razorpay.paymentId': paymentId } },
          { session }
        );
        if (!r.modifiedCount) throw ApiError.conflict('ALREADY');
        if (c.status !== 'pending') {
          // Payment arrived after the seats were released: take them again if still free.
          await inv.reserve({ schedule: c.schedule, travelDate: c.travelDate, booking: c._id, seats: c.seats, seg: inv.segOfBooking(route, c.boardingPoint, c.droppingPoint) }, session);
          if (c.fare?.coupon) await reserveUse(c.fare.coupon, session);
        }
        await Booking.create([{
          _id: c._id, bookingNo: `LB${code(8)}`, pnr: code(6), user: user._id,
          contact: c.contact, schedule: c.schedule, route: route._id, bus: bus._id, operator: operator._id,
          trip: tripSnapshot(schedule, route, bus, operator), travelDate: c.travelDate, departureAt, boardAt,
          boardingPoint: c.boardingPoint, droppingPoint: c.droppingPoint,
          passengers: c.passengers, seats: c.seats, fare: c.fare,
          whatsappUpdates: c.whatsappUpdates, gstDetails: c.gstDetails,
          status: 'confirmed', paymentStatus: 'paid', paymentMethod: payMethod, channel: 'online', createdBy: user._id,
        }], { session });
        await Payment.create([{
          booking: c._id, kind: 'payment', amount: c.fare.total, method: payMethod, reference: paymentId, createdBy: user._id,
        }], { session });
      });
      return 'created';
    } catch (e) {
      if (e.message === 'ALREADY') return (await Booking.exists({ _id: c._id })) ? 'existing' : false;
      if (e.code === 11000 && /bookingNo|pnr/.test(e.message) && attempt < 2) continue;
      if (e.code === 11000) {
        // Seats were taken by someone else after this checkout expired: money must go back.
        await Checkout.updateOne({ _id: c._id }, { $set: { status: 'refund_due', 'razorpay.paymentId': paymentId, paidAt: new Date() } });
        await alert({
          type: 'system', title: 'Refund needed: payment after seats were released',
          message: `Razorpay payment ${paymentId} (₹${c.fare.total}) for ${c.contact.name}, ${c.travelDate}, seats ${c.seats.join(', ')} arrived after the seats were re-booked. Refund it from Razorpay.`,
          link: '/admin/bookings/refunds',
        });
        throw ApiError.conflict('Your payment was received but the seats were taken meanwhile. The full amount will be refunded within 5–7 working days.');
      }
      throw e;
    }
  }
  return false;
}

/** Payment screen → Razorpay success callback. Verifies the signature and the payment, then confirms the booking. */
async function verifyPayment(user, id, body) {
  const c = await ownCheckout(user, id);
  if (c.status === 'paid') return { booking: await customerBooking(user, c._id), alreadyConfirmed: true };
  if (c.status === 'refund_due') throw ApiError.conflict('This payment is being refunded because the seats were taken meanwhile.');
  if (!c.razorpay.orderId || body.razorpay_order_id !== c.razorpay.orderId) throw ApiError.badRequest('Payment does not belong to this booking.');
  if (!payments.signatureValid(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
    throw ApiError.badRequest('Payment verification failed. If money was deducted, it will be refunded automatically.');
  }
  const paid = await payments.confirmPayment(body.razorpay_payment_id, { orderId: c.razorpay.orderId, amount: c.fare.total });
  const result = await confirm(c, paid.id, paid.method, user);
  if (result !== 'created') return { booking: await customerBooking(user, c._id), alreadyConfirmed: true };
  return { booking: await afterConfirmed(user, c), alreadyConfirmed: false };
}

/** A new booking was just made: admin + customer notifications, coupon limit check, ticket email. Runs once per booking. */
async function afterConfirmed(user, c) {
  const booking = await customerBooking(user, c._id);
  await bookingAlerts.created(booking, null);
  await customerAlerts.confirmed({ ...booking, user: user._id });
  if (c.fare?.coupon) await couponLimitCheck(c.fare.coupon).catch(() => {});
  sendTicketEmail(booking).catch((e) => console.error('[ticket-email]', e.message));
  return booking;
}

/**
 * Razorpay webhook (signature already checked by the controller).
 * payment.captured / order.paid: confirms the booking even when the app closed before calling verify-payment.
 * refund.failed: tells the admins to retry the refund.
 * Throws only for temporary failures (5xx), so Razorpay retries; everything else is answered and logged.
 */
async function handleWebhook(event) {
  const type = event?.event;
  if (type === 'payment.captured' || type === 'order.paid') {
    const p = event.payload?.payment?.entity;
    if (!p?.id || !p.order_id) return { result: 'ignored', reason: 'no payment in event' };
    const c = await Checkout.findOne({ 'razorpay.orderId': p.order_id });
    if (!c) return { result: 'ignored', reason: 'unknown order' };
    if (c.status === 'paid' || c.status === 'refund_due') return { result: 'existing' };
    const user = (await User.findById(c.user)) || { _id: c.user };
    try {
      // Read the payment back from Razorpay (never trust the event body for money) and capture it if needed.
      const paid = await payments.confirmPayment(p.id, { orderId: c.razorpay.orderId, amount: c.fare.total });
      const result = await confirm(c, paid.id, paid.method, user);
      if (result === 'created') await afterConfirmed(user, c);
      return { result: result || 'failed' };
    } catch (e) {
      if (!e.statusCode || e.statusCode >= 500) throw e;
      if (e.statusCode !== 409) {
        // e.g. amount mismatch: money is with Razorpay but no booking was made. A person must look at it.
        await alert({
          type: 'system', title: 'Payment received but booking not confirmed',
          message: `Razorpay payment ${p.id} for checkout ${c._id} (${c.contact.name}, ${c.travelDate}) could not be confirmed: ${e.message} Check it in Razorpay and refund if needed.`,
          link: '/admin/bookings/refunds',
        });
      }
      return { result: e.statusCode === 409 ? 'refund_due' : 'rejected' };
    }
  }
  if (type === 'refund.failed') {
    const r = event.payload?.refund?.entity || {};
    await alert({
      type: 'system', title: 'Razorpay refund failed',
      message: `Refund ${r.id || ''} of ₹${(r.amount || 0) / 100} for payment ${r.payment_id || ''}${r.notes?.booking ? ` (booking ${r.notes.booking})` : ''} failed. Retry it from the Razorpay dashboard.`,
      link: '/admin/bookings/refunds',
    });
    return { result: 'alerted' };
  }
  return { result: 'ignored', reason: 'event not used' };
}

/* ------------------------------ Ticket ------------------------------ */

/** Text inside the e-ticket QR: booking no + PNR + a short signature the conductor app can check. */
function qrData(b) {
  const sig = crypto.createHmac('sha256', env.jwt.secret).update(`${b.bookingNo}|${b.pnr}`).digest('hex').slice(0, 12);
  return `LAZYBUS|${b.bookingNo}|${b.pnr}|${sig}`;
}

const INSTRUCTIONS = (settings) => [
  'Carry a valid government ID (Aadhaar, PAN, Driving Licence, etc.) during travel.',
  'Reach the boarding point at least 15–20 minutes before departure.',
  'Show this e-ticket (printed or on mobile) to the bus staff while boarding.',
  require('../utils/refundPolicy').describePolicy(settings),
];

/** A booking as its owner sees it (Booking Success / E-Ticket). */
async function customerBooking(user, id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const own = await Booking.exists({ _id: id, user: user._id });
  if (!own) throw ApiError.notFound('Booking not found.');
  const b = await getBooking(id);
  const settings = await getSettingsDoc();
  const Route = require('../models/Route');
  const route = await Route.findById(b.route).select('stops fromCity toCity durationMinutes').lean();
  const dep = Number(b.trip.departureTime.slice(0, 2)) * 60 + Number(b.trip.departureTime.slice(3));
  const at = (offset) => {
    const m = dep + offset;
    return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  const stop = (name) => route?.stops?.find((s) => s.name === name);
  const arrMins = dep + (b.trip.durationMinutes || 0);
  const { addDays } = require('../utils/time');
  const place = (name) => {
    const st = stop(name);
    return { address: st?.address || '', phone: st?.phone || '', mapUrl: st?.mapUrl || '' };
  };
  // Crew phone numbers, delay of the day: only while the trip is ahead.
  const upcoming = b.status === 'confirmed' && new Date(b.departureAt).getTime() + (b.trip.durationMinutes || 0) * 60000 > Date.now();
  const tripDay = upcoming ? await require('./tripOps.service').ticketInfo(b).catch(() => null) : null;
  return {
    _id: b._id, bookingNo: b.bookingNo, pnr: b.pnr, status: b.status, paymentStatus: b.paymentStatus, paymentMethod: b.paymentMethod,
    trip: b.trip, travelDate: b.travelDate,
    departureAt: b.boardAt || b.departureAt, // the app shows "Completed" and the calendar entry from this: the customer's own stop
    arrivalTime: at(b.trip.durationMinutes || 0), arrivalDate: addDays(b.travelDate, Math.floor(arrMins / 1440)),
    boarding: { name: b.boardingPoint, time: at(stop(b.boardingPoint) ? leaveMin(stop(b.boardingPoint)) : 0), ...place(b.boardingPoint) },
    dropping: { name: b.droppingPoint, time: at(stop(b.droppingPoint)?.offsetMinutes ?? (b.trip.durationMinutes || 0)), ...place(b.droppingPoint) },
    crew: tripDay ? { driver: tripDay.driver, conductor: tripDay.conductor } : null,
    delay: tripDay?.delayMinutes ? { minutes: tripDay.delayMinutes, note: tripDay.delayNote } : null,
    passengers: b.passengers, seats: b.seats, contact: b.contact,
    fare: (({ coupon, couponRule, ...f }) => f)(b.fare),
    amounts: b.amounts,
    cancellation: b.cancellation?.at ? { at: b.cancellation.at, reason: b.cancellation.reason, refundAmount: b.cancellation.refundAmount } : null,
    whatsappUpdates: b.whatsappUpdates || false, gstDetails: b.gstDetails?.gstin ? b.gstDetails : null,
    cancelRequest: b.cancelRequest?.status && b.cancelRequest.status !== 'withdrawn'
      ? { status: b.cancelRequest.status, at: b.cancelRequest.at, reason: b.cancelRequest.reason, refundEstimate: b.cancelRequest.refundEstimate || 0, note: b.cancelRequest.note || '', decidedAt: b.cancelRequest.decidedAt || null }
      : null,
    actions: { canCancel: b.actions.canCancel && new Date() <= new Date(b.actions.cancelCutoffAt) && b.cancelRequest?.status !== 'pending', cancelCutoffAt: b.actions.cancelCutoffAt, refundIfCancelledNow: b.actions.policyRefund },
    ticket: { qrData: b.status === 'confirmed' ? qrData(b) : null, instructions: INSTRUCTIONS(settings) },
    createdAt: b.createdAt,
  };
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

/** Booking confirmation email. Never throws into the payment flow (caller catches). */
async function sendTicketEmail(b) {
  if (!b.contact.email || !env.smtp.user || !env.smtp.pass) return;
  const t = b.trip;
  const rows = [
    ['Booking ID', b.bookingNo], ['PNR', b.pnr], ['Route', `${t.fromCity} → ${t.toCity}`],
    ['Date', b.travelDate], ['Departure', `${t.departureTime} from ${b.boarding.name}`], ['Bus', `${t.operatorName} • ${t.busType}`],
    ['Seats', b.seats.join(', ')], ['Passengers', b.passengers.map((p) => `${p.name} (${p.gender[0].toUpperCase()}, ${p.age}) – ${p.seatNo}`).join('<br>')],
    ['Total paid', `₹${b.fare.total}`],
  ];
  await sendEmail(nodemailer, {
    to: b.contact.email,
    subject: `Booking confirmed: ${t.fromCity} → ${t.toCity} on ${b.travelDate} (PNR ${b.pnr})`,
    text: rows.map(([k, v]) => `${k}: ${String(v).replace(/<br>/g, ', ')}`).join('\n'),
    html: `<h2 style="font-family:sans-serif">Your bus ticket is confirmed ✅</h2>
<table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:6px 12px;color:#64748b">${esc(k)}</td><td style="padding:6px 12px;font-weight:600">${k === 'Passengers' ? v.split('<br>').map(esc).join('<br>') : esc(v)}</td></tr>`).join('')}</table>
<p style="font-family:sans-serif;font-size:13px;color:#64748b">Show your e-ticket in the LazyBus app while boarding.</p>`,
  });
}

module.exports = { quote, createCheckout, getCheckout, abandon, verifyPayment, handleWebhook, expireStale, customerBooking, qrData, PAY_MINUTES };
