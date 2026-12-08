const mongoose = require('mongoose');
const SeatHold = require('../models/SeatHold');
const Seat = require('../models/Seat');
const ApiError = require('../utils/ApiError');

const HOLD_MINUTES = 10;

const live = () => ({ expiresAt: { $gt: new Date() } });
const clock = (d) => d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });

/** Active holds on one trip, or on several schedules for one date. */
function activeHolds(schedule, travelDate) {
  const s = Array.isArray(schedule) ? { $in: schedule } : schedule;
  return SeatHold.find({ schedule: s, travelDate, ...live() }).select('schedule seatNo user expiresAt').lean();
}

/** Throws if any of the seats is held by someone other than `exceptUser` (used before booking seats). */
async function assertNotHeld(schedule, travelDate, seats, exceptUser = null) {
  const holds = await SeatHold.find({
    schedule, travelDate, seatNo: { $in: seats }, ...live(),
    ...(exceptUser && { user: { $ne: exceptUser } }),
  }).lean();
  if (holds.length) {
    const until = new Date(Math.max(...holds.map((h) => h.expiresAt.getTime())));
    throw ApiError.conflict(`Seat(s) ${holds.map((h) => h.seatNo).join(', ')} are being booked by a customer right now (held until ${clock(until)}). Please pick other seats.`);
  }
}

/** The customer's current hold on a trip, or null. */
async function myHold(userId, schedule, travelDate) {
  const holds = await SeatHold.find({ user: userId, schedule, travelDate, ...live() }).sort({ seatNo: 1 }).lean();
  if (!holds.length) return null;
  return { scheduleId: schedule, travelDate, seats: holds.map((h) => h.seatNo), expiresAt: holds[0].expiresAt };
}

/**
 * Hold `seats` on a trip for the customer, replacing any earlier hold they had on that trip.
 * trip = result of loadTrip (already checked to be bookable).
 */
async function holdSeats(userId, trip, travelDate, seats, maxSeats) {
  const { schedule, bus } = trip;
  if (seats.length > maxSeats) throw ApiError.badRequest(`Maximum ${maxSeats} seats per booking.`);
  if (new Set(seats).size !== seats.length) throw ApiError.badRequest('A seat is selected twice.');
  const invalid = seats.filter((s) => !bus.seatNumbers.includes(s));
  if (invalid.length) throw ApiError.badRequest(`Seat(s) ${invalid.join(', ')} do not exist on this bus.`);

  const booked = await Seat.find({ schedule: schedule._id, travelDate, seatNo: { $in: seats } }).select('seatNo').lean();
  if (booked.length) throw ApiError.conflict(`Seat(s) ${booked.map((b) => b.seatNo).join(', ')} are already booked. Please pick other seats.`);
  await assertNotHeld(schedule._id, travelDate, seats, userId);

  const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60 * 1000);
  try {
    await mongoose.connection.transaction(async (session) => {
      await SeatHold.deleteMany({ schedule: schedule._id, travelDate, user: userId }, { session });
      // Expired holds may still be on these seats until the TTL monitor runs.
      await SeatHold.deleteMany({ schedule: schedule._id, travelDate, seatNo: { $in: seats }, expiresAt: { $lte: new Date() } }, { session });
      await SeatHold.insertMany(seats.map((seatNo) => ({ schedule: schedule._id, travelDate, seatNo, user: userId, expiresAt })), { session });
    });
  } catch (e) {
    if (e.code === 11000) throw ApiError.conflict('Someone else just picked one of these seats. Please pick other seats.');
    throw e;
  }
  return { scheduleId: schedule._id, travelDate, seats: [...seats].sort(), expiresAt, holdMinutes: HOLD_MINUTES };
}

async function releaseHold(userId, schedule, travelDate) {
  const r = await SeatHold.deleteMany({ user: userId, schedule, travelDate });
  return { released: r.deletedCount };
}

module.exports = { HOLD_MINUTES, activeHolds, assertNotHeld, myHold, holdSeats, releaseHold };
