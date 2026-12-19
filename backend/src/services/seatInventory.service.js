const mongoose = require('mongoose');
const Seat = require('../models/Seat');
const { findByStops } = require('../utils/segment');

/**
 * Seats are sold per leg (leg k = stop k → stop k+1). These helpers turn a part of the route
 * (seg = { i, j } stop indexes from utils/segment) into legs and answer "which seats are busy on it".
 */

/** The legs a ride from stop i to stop j uses. */
const legsOf = (seg) => Array.from({ length: Math.max(1, seg.j - seg.i) }, (_, k) => seg.i + k);

/** Mongo filter for documents on any of seg's legs. */
const onLegs = (seg) => ({ leg: { $gte: seg.i, $lt: Math.max(seg.j, seg.i + 1) } });

/** The whole route (first boarding point → last dropping point). */
function wholeSeg(route) {
  try {
    return findByStops(route);
  } catch {
    return { i: 0, j: 1 };
  }
}

/** seg for a booking's boarding / dropping point names; falls back to the whole route if a name is gone. */
function segOfBooking(route, boarding, dropping) {
  try {
    return findByStops(route, boarding, dropping);
  } catch {
    return wholeSeg(route);
  }
}

/** One Seat document per seat per leg. */
const legDocs = (base, seats, seg) => seats.flatMap((seatNo) => legsOf(seg).map((leg) => ({ ...base, seatNo, leg })));

/** Seat labels taken on any leg of seg (optionally only among `seats`). */
async function takenSeats(schedule, travelDate, seg, seats = null, session = null) {
  const q = { schedule, travelDate, ...onLegs(seg), ...(seats && { seatNo: { $in: seats } }) };
  const rows = await Seat.find(q).select('seatNo blocked').session(session).lean();
  return { seats: [...new Set(rows.map((r) => r.seatNo))], blocked: [...new Set(rows.filter((r) => r.blocked).map((r) => r.seatNo))] };
}

/** Busy seat count per schedule for one date, each schedule on its own part of the route: Map(scheduleId → n). */
async function busyCounts(date, segBySchedule) {
  const entries = [...segBySchedule.entries()];
  if (!entries.length) return new Map();
  const rows = await Seat.aggregate([
    { $match: { travelDate: date, $or: entries.map(([id, seg]) => ({ schedule: new mongoose.Types.ObjectId(String(id)), ...onLegs(seg) })) } },
    { $group: { _id: { s: '$schedule', n: '$seatNo' } } },
    { $group: { _id: '$_id.s', n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

/** Writes a booking's (or checkout's) seats on its legs. Throws Mongo 11000 if any is already taken. */
function reserve({ schedule, travelDate, booking, seats, seg, blocked = false }, session) {
  return Seat.insertMany(legDocs({ schedule, travelDate, booking, ...(blocked && { blocked }) }, seats, seg), { session });
}

/**
 * Re-writes the legs of every upcoming booking on a route after its stops changed (indexes move when a stop is
 * added or removed). Throws ApiError if a booked stop was removed or two bookings would now overlap.
 */
async function remapRoute(route, session) {
  const Booking = require('../models/Booking');
  const Schedule = require('../models/Schedule');
  const ApiError = require('../utils/ApiError');
  const scheduleIds = await Schedule.find({ route: route._id }).distinct('_id').session(session);
  if (!scheduleIds.length) return 0;
  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const bookings = await Booking.find({ schedule: { $in: scheduleIds }, travelDate: { $gte: today }, status: 'confirmed' })
    .select('schedule travelDate seats boardingPoint droppingPoint bookingNo').session(session).lean();
  // First work out every booking's new legs, then clear all old legs, then write the new ones:
  // one by one, a booking could clash with another's legs that have not moved yet.
  const plan = [];
  for (const b of bookings) {
    let seg;
    try {
      seg = findByStops(route, b.boardingPoint, b.droppingPoint);
    } catch {
      throw ApiError.conflict(`Booking ${b.bookingNo} (${b.travelDate}) uses "${b.boardingPoint} → ${b.droppingPoint}", which is not on the route any more. Keep that stop or cancel the booking first.`);
    }
    const blocked = (await Seat.countDocuments({ booking: b._id, blocked: true }).session(session)) > 0;
    plan.push({ b, seg, blocked });
  }
  await Seat.deleteMany({ booking: { $in: bookings.map((b) => b._id) } }, { session });
  // Seats the admin held back move too (written again below, after the bookings).
  await Seat.deleteMany({ schedule: { $in: scheduleIds }, travelDate: { $gte: today }, blocked: true }, { session });
  for (const { b, seg, blocked } of plan) {
    try {
      await reserve({ schedule: b.schedule, travelDate: b.travelDate, booking: b._id, seats: b.seats, seg, blocked }, session);
    } catch (e) {
      if (e.code === 11000) throw ApiError.conflict(`After this change booking ${b.bookingNo} (${b.travelDate}) would share a seat with another booking. Undo the stop change.`);
      throw e;
    }
  }
  try {
    await require('./tripOps.service').remapBlocks(route, session);
  } catch (e) {
    if (e.code === 11000) throw ApiError.conflict('After this change a blocked seat would clash with a booking. Release the block first or undo the stop change.');
    throw e;
  }
  return bookings.length;
}

/**
 * One-time copy of the old whole-trip "seats" collection into per-leg documents (runs at start-up, safe to repeat).
 * Each old seat is spread over the legs of its booking's boarding → dropping points.
 */
async function migrateSeatLegs() {
  const db = mongoose.connection.db;
  const exists = await db.listCollections({ name: 'seats' }).hasNext();
  if (!exists) return 0;
  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const old = await db.collection('seats').find({ travelDate: { $gte: today } }).toArray();
  if (!old.length) return 0;
  const done = new Set((await Seat.distinct('booking', { booking: { $in: [...new Set(old.map((s) => String(s.booking)))].map((x) => new mongoose.Types.ObjectId(x)) } })).map(String));
  const Booking = require('../models/Booking');
  const Checkout = require('../models/Checkout');
  const Schedule = require('../models/Schedule');
  const byBooking = new Map();
  old.filter((s) => !done.has(String(s.booking))).forEach((s) => {
    const k = String(s.booking);
    if (!byBooking.has(k)) byBooking.set(k, []);
    byBooking.get(k).push(s);
  });
  let copied = 0;
  for (const [id, rows] of byBooking) {
    const b = (await Booking.findById(id).select('boardingPoint droppingPoint status').lean()) || (await Checkout.findById(id).select('boardingPoint droppingPoint status').lean());
    // Only live seats: a booking cancelled after the move has no legs and must not come back.
    if (!b || !['confirmed', 'pending'].includes(b.status)) continue;
    const sched = await Schedule.findById(rows[0].schedule).populate('route').lean();
    if (!sched?.route) continue;
    const seg = segOfBooking(sched.route, b?.boardingPoint, b?.droppingPoint);
    try {
      await reserve({ schedule: rows[0].schedule, travelDate: rows[0].travelDate, booking: rows[0].booking, seats: rows.map((r) => r.seatNo), seg });
      copied += rows.length;
    } catch (e) {
      if (e.code !== 11000) throw e;
    }
  }
  if (copied) console.log(`[seats] copied ${copied} old seat(s) into per-leg seats`);
  return copied;
}

/**
 * Ladies seat rule (admin → Settings, on by default): a male passenger may not take the seat right beside
 * a woman from another booking on the same part of the route. Throws ApiError naming the seat.
 */
async function assertLadiesRule({ schedule, travelDate, seg, bus, passengers, settings }) {
  if (settings && settings.ladiesSeatRule === false) return;
  const { neighbourOf } = require('../utils/seatLayout');
  const ApiError = require('../utils/ApiError');
  const Booking = require('../models/Booking');
  const own = new Set(passengers.map((p) => p.seatNo));
  const men = passengers.filter((p) => p.gender === 'male');
  const pairs = men.map((p) => [p.seatNo, neighbourOf(bus, p.seatNo)]).filter(([, n]) => n && !own.has(n));
  if (!pairs.length) return;
  const legs = await Seat.find({ schedule, travelDate, seatNo: { $in: pairs.map(([, n]) => n) }, ...onLegs(seg), blocked: { $ne: true } }).select('seatNo booking').lean();
  if (!legs.length) return;
  const bookings = await Booking.find({ _id: { $in: [...new Set(legs.map((x) => String(x.booking)))] }, status: 'confirmed' }).select('passengers').lean();
  const ladies = new Set(bookings.flatMap((b) => b.passengers.filter((p) => p.gender === 'female').map((p) => p.seatNo)));
  const clash = pairs.find(([, n]) => ladies.has(n));
  if (clash) throw ApiError.conflict(`Seat ${clash[0]} is next to a lady passenger (seat ${clash[1]}). Please pick another seat for the male passenger.`);
}

/** Free seats sitting next to a woman (shown as "Ladies" in the seat map so men can avoid them). */
async function seatsBesideLadies(bus, taken, bookings) {
  const { neighbourOf } = require('../utils/seatLayout');
  const ladies = new Set(bookings.flatMap((b) => b.passengers.filter((p) => p.gender === 'female').map((p) => p.seatNo)));
  const out = new Set();
  bus.seatNumbers.forEach((no) => {
    const n = neighbourOf(bus, no);
    if (n && ladies.has(n) && !taken.has(no)) out.add(no);
  });
  return out;
}

module.exports = { assertLadiesRule, seatsBesideLadies, legsOf, onLegs, wholeSeg, segOfBooking, legDocs, takenSeats, busyCounts, reserve, remapRoute, migrateSeatLegs };
