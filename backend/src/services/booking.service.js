const crypto = require('crypto');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Schedule = require('../models/Schedule');
const Seat = require('../models/Seat');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const { pagination, searchFilter, enumFilter, pageResult } = require('../utils/query');
const { todayIST, istToDate, weekdayOf } = require('../utils/time');
const { BOOKING_STATUS, PAYMENT_STATUS } = require('../utils/constants');
const { getSettingsDoc } = require('./settings.service');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const code = (len) => Array.from(crypto.randomBytes(len), (b) => ALPHABET[b % ALPHABET.length]).join('');
const money = (n) => Math.round(n * 100) / 100;

async function loadTrip(scheduleId, travelDate) {
  if (!mongoose.isValidObjectId(scheduleId)) throw ApiError.badRequest('Schedule is invalid.');
  const schedule = await Schedule.findById(scheduleId).populate('route').populate('bus').populate('operator');
  if (!schedule) throw ApiError.badRequest('Selected schedule does not exist.');
  const { route, bus, operator } = schedule;
  if (schedule.status !== 'active') throw ApiError.badRequest('This schedule is inactive.');
  if (!route || route.status !== 'active') throw ApiError.badRequest('This route is inactive.');
  if (!bus || bus.status !== 'active') throw ApiError.badRequest('This bus is not active (inactive or under maintenance).');
  if (!operator || operator.status !== 'active') throw ApiError.badRequest('This operator is not active.');

  if (schedule.validFrom && travelDate < schedule.validFrom) throw ApiError.badRequest(`This schedule runs from ${schedule.validFrom}.`);
  if (schedule.validTo && travelDate > schedule.validTo) throw ApiError.badRequest(`This schedule ended on ${schedule.validTo}.`);
  if (!schedule.days.includes(weekdayOf(travelDate))) throw ApiError.badRequest('This bus does not run on the selected date.');

  const departureAt = istToDate(travelDate, schedule.departureTime);
  if (departureAt <= new Date()) throw ApiError.badRequest('This trip has already departed.');
  return { schedule, route, bus, operator, departureAt };
}

/** Seat map for one trip: every seat label and which are already taken. */
async function seatMap(scheduleId, travelDate) {
  if (!mongoose.isValidObjectId(scheduleId)) throw ApiError.notFound('Schedule not found.');
  const schedule = await Schedule.findById(scheduleId).populate('bus', 'seatNumbers totalSeats name regNo type');
  if (!schedule) throw ApiError.notFound('Schedule not found.');
  const taken = await Seat.find({ schedule: schedule._id, travelDate }).select('seatNo -_id').lean();
  const booked = taken.map((t) => t.seatNo);
  return {
    seatNumbers: schedule.bus.seatNumbers,
    booked,
    available: schedule.bus.seatNumbers.length - booked.length,
    baseFare: schedule.baseFare,
  };
}

function pickStop(route, name, kind, fallback) {
  if (!route.stops.length) {
    if (name && name.trim().toLowerCase() !== fallback.toLowerCase()) throw ApiError.badRequest(`This route has no stops; ${kind} point must be ${fallback}.`);
    return fallback;
  }
  const allowed = route.stops.filter((s) => s.type === 'both' || s.type === kind);
  if (!name) return allowed[kind === 'boarding' ? 0 : allowed.length - 1]?.name || fallback;
  const hit = allowed.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  if (!hit) throw ApiError.badRequest(`"${name}" is not a ${kind} point on this route.`);
  return hit.name;
}

/** Counter / admin booking: payment is collected at the counter, so the booking is confirmed + paid. */
async function createBooking(input, admin) {
  const settings = await getSettingsDoc();
  const { schedule, route, bus, operator, departureAt } = await loadTrip(input.scheduleId, input.travelDate);

  const seats = input.passengers.map((p) => p.seatNo.trim());
  if (seats.length > settings.maxSeatsPerBooking) throw ApiError.badRequest(`Maximum ${settings.maxSeatsPerBooking} seats per booking.`);
  if (new Set(seats).size !== seats.length) throw ApiError.badRequest('Each passenger needs a different seat.');
  const invalid = seats.filter((s) => !bus.seatNumbers.includes(s));
  if (invalid.length) throw ApiError.badRequest(`Seat(s) ${invalid.join(', ')} do not exist on this bus.`);

  const boardingPoint = pickStop(route, input.boardingPoint, 'boarding', route.fromCity);
  const droppingPoint = pickStop(route, input.droppingPoint, 'dropping', route.toCity);

  const seatTotal = money(schedule.baseFare * seats.length);
  const convenienceFee = money(settings.convenienceFee);
  const gst = money((seatTotal * settings.gstRate) / 100);
  const fare = {
    seatFare: schedule.baseFare, seatTotal, discount: 0, couponCode: '',
    convenienceFee, gstRate: settings.gstRate, gst, total: money(seatTotal + convenienceFee + gst),
  };

  let created;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    try {
      await mongoose.connection.transaction(async (session) => {
        const [booking] = await Booking.create([{
          bookingNo: `LB${code(8)}`,
          pnr: code(6),
          contact: { name: input.contact.name.trim(), phone: input.contact.phone.trim(), email: (input.contact.email || '').trim() },
          schedule: schedule._id, route: route._id, bus: bus._id, operator: operator._id,
          trip: {
            fromCity: route.fromCity, toCity: route.toCity, operatorName: operator.name, busName: bus.name,
            busRegNo: bus.regNo, busType: bus.type, departureTime: schedule.departureTime, durationMinutes: route.durationMinutes,
          },
          travelDate: input.travelDate, departureAt, boardingPoint, droppingPoint,
          passengers: input.passengers.map((p) => ({ name: p.name.trim(), age: p.age, gender: p.gender, seatNo: p.seatNo.trim() })),
          seats, fare, status: 'confirmed', paymentStatus: 'paid',
          paymentMethod: input.paymentMethod, channel: 'counter', createdBy: admin._id,
        }], { session });
        await Seat.insertMany(seats.map((seatNo) => ({ schedule: schedule._id, travelDate: input.travelDate, seatNo, booking: booking._id })), { session });
        await Payment.create([{
          booking: booking._id, kind: 'payment', amount: fare.total, method: input.paymentMethod,
          reference: (input.paymentReference || '').trim(), createdBy: admin._id,
        }], { session });
        created = booking;
      });
    } catch (e) {
      created = undefined;
      if (e.code === 11000 && /seats|schedule_1_travelDate_1_seatNo_1/.test(e.message)) {
        const taken = await Seat.find({ schedule: schedule._id, travelDate: input.travelDate, seatNo: { $in: seats } }).lean();
        throw ApiError.conflict(`Seat(s) ${taken.map((t) => t.seatNo).join(', ') || seats.join(', ')} already booked. Please pick other seats.`);
      }
      if (e.code === 11000 && attempt < 2) continue; // bookingNo / PNR collision – retry with new codes
      throw e;
    }
  }
  return getBooking(created._id);
}

async function listBookings(q) {
  const page = pagination(q);
  const filter = searchFilter(q.search, ['bookingNo', 'pnr', 'contact.name', 'contact.phone', 'contact.email', 'trip.fromCity', 'trip.toCity']);
  const status = enumFilter(q.status, BOOKING_STATUS, 'Status');
  const paymentStatus = enumFilter(q.paymentStatus, PAYMENT_STATUS, 'Payment status');
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  if (q.travelFrom || q.travelTo) {
    if ((q.travelFrom && !dateRe.test(q.travelFrom)) || (q.travelTo && !dateRe.test(q.travelTo))) throw ApiError.badRequest('Dates must be YYYY-MM-DD.');
    filter.travelDate = { ...(q.travelFrom && { $gte: q.travelFrom }), ...(q.travelTo && { $lte: q.travelTo }) };
  }
  if (q.operator) filter.operator = q.operator;
  if (q.route) filter.route = q.route;
  const [items, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit).lean(),
    Booking.countDocuments(filter),
  ]);
  return pageResult(items, total, page);
}

async function getBooking(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const booking = await Booking.findById(id).populate('createdBy', 'firstName lastName').populate('cancellation.by', 'firstName lastName').lean();
  if (!booking) throw ApiError.notFound('Booking not found.');
  booking.payments = await Payment.find({ booking: booking._id }).sort({ createdAt: 1 }).lean();
  return booking;
}

/** Refund policy: before the cut-off → everything except the convenience fee; after → nothing. Admin may override. */
async function cancelBooking(id, { reason, refundAmount }, admin) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Booking not found.');
  const settings = await getSettingsDoc();
  const booking = await Booking.findById(id);
  if (!booking) throw ApiError.notFound('Booking not found.');
  if (booking.status !== 'confirmed') throw ApiError.badRequest('Only confirmed bookings can be cancelled.');
  if (booking.travelDate < todayIST() || booking.departureAt <= new Date()) throw ApiError.badRequest('This trip has already departed and cannot be cancelled.');

  const cutoff = new Date(booking.departureAt.getTime() - settings.cancellationCutoffHours * 3600 * 1000);
  const policyRefund = new Date() <= cutoff ? money(booking.fare.total - booking.fare.convenienceFee) : 0;
  let refund = policyRefund;
  if (refundAmount !== undefined) {
    if (refundAmount > booking.fare.total) throw ApiError.badRequest(`Refund cannot be more than the amount paid (₹${booking.fare.total}).`);
    refund = money(refundAmount);
  }

  await mongoose.connection.transaction(async (session) => {
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: 'confirmed' },
      {
        $set: {
          status: 'cancelled',
          paymentStatus: refund <= 0 ? 'paid' : refund >= booking.fare.total ? 'refunded' : 'partially_refunded',
          cancellation: { at: new Date(), by: admin._id, reason: reason.trim(), refundAmount: refund },
        },
      },
      { session, new: true }
    );
    if (!updated) throw ApiError.conflict('This booking was already cancelled.');
    await Seat.deleteMany({ booking: booking._id }, { session });
    if (refund > 0) {
      await Payment.create([{ booking: booking._id, kind: 'refund', amount: refund, method: booking.paymentMethod, createdBy: admin._id }], { session });
    }
  });
  const result = await getBooking(booking._id);
  return { booking: result, policyRefund };
}

module.exports = { createBooking, listBookings, getBooking, cancelBooking, seatMap };
