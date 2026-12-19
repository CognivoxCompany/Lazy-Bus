const mongoose = require('mongoose');
const SeatHold = require('../models/SeatHold');
const ApiError = require('../utils/ApiError');
const { onLegs, legDocs, wholeSeg, takenSeats } = require('./seatInventory.service');

const HOLD_MINUTES = 10;

const live = () => ({ expiresAt: { $gt: new Date() } });
const clock = (d) => d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });

/** One row per held seat (holds are stored per leg). */
const uniq = (rows) => {
  const m = new Map();
  rows.forEach((h) => m.set(`${h.schedule}|${h.seatNo}|${h.user}`, h));
  return [...m.values()];
};

/** Active holds on one trip (on seg's legs when given), or on several schedules for one date. */
async function activeHolds(schedule, travelDate, seg = null) {
  const s = Array.isArray(schedule) ? { $in: schedule } : schedule;
  return uniq(await SeatHold.find({ schedule: s, travelDate, ...live(), ...(seg && onLegs(seg)) }).select('schedule seatNo user expiresAt').lean());
}

/** Throws if any of the seats is held by someone other than `exceptUser` (used before booking seats). */
async function assertNotHeld(schedule, travelDate, seats, exceptUser = null, seg = null) {
  const holds = uniq(await SeatHold.find({
    schedule, travelDate, seatNo: { $in: seats }, ...live(), ...(seg && onLegs(seg)),
    ...(exceptUser && { user: { $ne: exceptUser } }),
  }).lean());
  if (holds.length) {
    const until = new Date(Math.max(...holds.map((h) => h.expiresAt.getTime())));
    throw ApiError.conflict(`Seat(s) ${holds.map((h) => h.seatNo).join(', ')} are being booked by a customer right now (held until ${clock(until)}). Please pick other seats.`);
  }
}

/** The customer's current hold on a trip, or null. */
async function myHold(userId, schedule, travelDate) {
  const holds = await SeatHold.find({ user: userId, schedule, travelDate, ...live() }).sort({ seatNo: 1 }).lean();
  if (!holds.length) return null;
  return { scheduleId: schedule, travelDate, seats: [...new Set(holds.map((h) => h.seatNo))], expiresAt: holds[0].expiresAt };
}

/**
 * Hold `seats` on a trip for the customer, replacing any earlier hold they had on that trip.
 * trip = result of loadTrip (already checked to be bookable).
 */
async function holdSeats(userId, trip, travelDate, seats, maxSeats, seg = null) {
  const { schedule, bus } = trip;
  seg = seg || wholeSeg(trip.route);
  if (seats.length > maxSeats) throw ApiError.badRequest(`Maximum ${maxSeats} seats per booking.`);
  if (new Set(seats).size !== seats.length) throw ApiError.badRequest('A seat is selected twice.');
  const invalid = seats.filter((s) => !bus.seatNumbers.includes(s));
  if (invalid.length) throw ApiError.badRequest(`Seat(s) ${invalid.join(', ')} do not exist on this bus.`);

  const booked = (await takenSeats(schedule._id, travelDate, seg, seats)).seats;
  if (booked.length) throw ApiError.conflict(`Seat(s) ${booked.join(', ')} are already booked. Please pick other seats.`);
  await assertNotHeld(schedule._id, travelDate, seats, userId, seg);

  const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60 * 1000);
  try {
    await mongoose.connection.transaction(async (session) => {
      await SeatHold.deleteMany({ schedule: schedule._id, travelDate, user: userId }, { session });
      // Expired holds may still be on these seats until the TTL monitor runs.
      await SeatHold.deleteMany({ schedule: schedule._id, travelDate, seatNo: { $in: seats }, expiresAt: { $lte: new Date() } }, { session });
      await SeatHold.insertMany(legDocs({ schedule: schedule._id, travelDate, user: userId, expiresAt }, seats, seg), { session });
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
