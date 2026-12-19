const mongoose = require('mongoose');
const Schedule = require('../models/Schedule');
const Booking = require('../models/Booking');
const Seat = require('../models/Seat');
const Staff = require('../models/Staff');
const TripDay = require('../models/TripDay');
const ApiError = require('../utils/ApiError');
const { stopsOf, findByStops, leaveMin } = require('../utils/segment');
const { todayIST, istToDate } = require('../utils/time');
const inv = require('./seatInventory.service');

/*
 * Day-of-travel work on one trip (schedule + date): passenger chart, cancel the whole trip, tell passengers
 * the bus is late, hold seats back for staff / agents, crew of the day and who got on.
 */

const clock = (m) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
const minutesOf = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const natural = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true });

async function loadSchedule(scheduleId, date) {
  if (!mongoose.isValidObjectId(scheduleId)) throw ApiError.notFound('Schedule not found.');
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw ApiError.badRequest('date must be YYYY-MM-DD.');
  const schedule = await Schedule.findById(scheduleId).populate('route').populate('bus').populate('operator', 'name phone');
  if (!schedule) throw ApiError.notFound('Schedule not found.');
  return schedule;
}

const dayOf = (schedule, date) => TripDay.findOne({ schedule: schedule._id || schedule, travelDate: date });
const ensureDay = (schedule, date) => TripDay.findOneAndUpdate(
  { schedule: schedule._id || schedule, travelDate: date },
  { $setOnInsert: { schedule: schedule._id || schedule, travelDate: date } },
  { upsert: true, new: true }
);

const staffCard = (s) => (s ? { _id: s._id, name: s.name, phone: s.phone, kind: s.kind } : null);

/** Driver and conductor of a trip: the ones set for the day, else the ones assigned to the bus. */
async function crewOf(schedule, day) {
  const busId = schedule.bus?._id || schedule.bus;
  const [setDriver, setConductor, busStaff] = await Promise.all([
    day?.driver ? Staff.findById(day.driver).lean() : null,
    day?.conductor ? Staff.findById(day.conductor).lean() : null,
    Staff.find({ bus: busId, status: 'active' }).sort({ createdAt: 1 }).lean(),
  ]);
  return {
    driver: staffCard(setDriver || busStaff.find((s) => s.kind === 'driver')),
    conductor: staffCard(setConductor || busStaff.find((s) => s.kind === 'conductor')),
  };
}

/** Stop time-table of the trip (with the delay of the day, if any). */
function timetable(schedule, date, delay = 0) {
  const route = schedule.route;
  const stops = stopsOf(route);
  const start = minutesOf(schedule.departureTime) + delay;
  return stops.map((s, k) => {
    const last = k === stops.length - 1;
    const m = start + (last ? route.durationMinutes : s.offsetMinutes || 0); // reaches
    const halt = k > 0 && !last ? s.haltMinutes || 0 : 0;
    const out = { index: k, name: s.name, city: s.city || '', type: s.type || 'both', time: clock(m), dayOffset: Math.floor(m / 1440), address: s.address || '', phone: s.phone || '' };
    if (halt) Object.assign(out, { haltMinutes: halt, leaveTime: clock(start + leaveMin(s)), leaveDayOffset: Math.floor((start + leaveMin(s)) / 1440) });
    return out;
  });
}

/** GET – the passenger chart of a trip, in boarding order. */
async function manifest(scheduleId, date) {
  const schedule = await loadSchedule(scheduleId, date);
  const day = await dayOf(schedule, date);
  const [bookings, crew] = await Promise.all([
    Booking.find({ schedule: schedule._id, travelDate: date, status: 'confirmed' }).lean(),
    crewOf(schedule, day),
  ]);
  const times = timetable(schedule, date, day?.delayMinutes || 0);
  const indexOf = (name) => {
    try {
      return findByStops(schedule.route, name, undefined).i;
    } catch {
      return 0;
    }
  };
  const boarded = new Map((day?.boarding || []).map((x) => [`${x.booking}|${x.seatNo}`, x.status]));
  const rows = bookings.flatMap((b) => b.passengers.map((p) => {
    const k = indexOf(b.boardingPoint);
    return {
      booking: b._id, bookingNo: b.bookingNo, pnr: b.pnr, seatNo: p.seatNo, name: p.name, age: p.age, gender: p.gender,
      phone: b.contact?.phone || '', boardingPoint: b.boardingPoint, droppingPoint: b.droppingPoint,
      boardingTime: times[k]?.leaveTime || times[k]?.time || '', stopIndex: k, channel: b.channel, paymentMethod: b.paymentMethod,
      paymentStatus: b.paymentStatus, fare: b.passengers.length ? Math.round((b.fare.total / b.passengers.length) * 100) / 100 : 0,
      status: boarded.get(`${b._id}|${p.seatNo}`) || 'pending',
    };
  })).sort((a, b) => a.stopIndex - b.stopIndex || natural(a.seatNo, b.seatNo));

  const total = schedule.bus.seatNumbers.length;
  const blocks = (day?.blocks || []).map((x) => ({ _id: x._id, seats: x.seats, note: x.note, boardingPoint: x.boardingPoint, droppingPoint: x.droppingPoint, at: x.at }));
  return {
    trip: {
      scheduleId: schedule._id, travelDate: date, departureTime: schedule.departureTime, departureAt: istToDate(date, schedule.departureTime),
      route: { _id: schedule.route._id, code: schedule.route.code, fromCity: schedule.route.fromCity, toCity: schedule.route.toCity },
      bus: { _id: schedule.bus._id, name: schedule.bus.name, regNo: schedule.bus.regNo, type: schedule.bus.type, seatNumbers: schedule.bus.seatNumbers },
      operator: schedule.operator?.name || '',
      offDay: (schedule.offDates || []).includes(date),
    },
    status: {
      cancelled: Boolean(day?.cancelled), cancelReason: day?.cancelReason || '', cancelledAt: day?.cancelledAt || null,
      delayMinutes: day?.delayMinutes || 0, delayNote: day?.delayNote || '',
    },
    crew,
    timetable: times,
    passengers: rows,
    blocks,
    summary: {
      totalSeats: total, passengers: rows.length, bookings: bookings.length,
      blockedSeats: [...new Set(blocks.flatMap((x) => x.seats))].length,
      boarded: rows.filter((r) => r.status === 'boarded').length, noShow: rows.filter((r) => r.status === 'no_show').length,
      collected: Math.round(bookings.reduce((a, b) => a + (b.fare?.total || 0), 0) * 100) / 100,
    },
  };
}

/**
 * POST – cancel the whole trip (bus breakdown, strike …): every booking is cancelled with a FULL refund,
 * passengers are told, and the date is closed for new bookings. Failures (e.g. a refund the gateway refused)
 * are reported per booking; run it again to retry them.
 */
async function cancelTrip(scheduleId, date, { reason }, admin) {
  const schedule = await loadSchedule(scheduleId, date);
  if (date < todayIST()) throw ApiError.badRequest('This trip is in the past.');
  const why = String(reason || '').trim();
  if (why.length < 3) throw ApiError.badRequest('Write a reason for the passengers (e.g. "bus breakdown").');
  await Schedule.updateOne({ _id: schedule._id }, { $addToSet: { offDates: date } });
  await TripDay.updateOne(
    { schedule: schedule._id, travelDate: date },
    { $set: { cancelled: true, cancelReason: why, cancelledAt: new Date() }, $setOnInsert: { schedule: schedule._id, travelDate: date } },
    { upsert: true }
  );
  const { cancelBooking } = require('./booking.service');
  const bookings = await Booking.find({ schedule: schedule._id, travelDate: date, status: 'confirmed' }).select('_id bookingNo').lean();
  const done = [];
  const failed = [];
  for (const b of bookings) {
    try {
      const r = await cancelBooking(String(b._id), { reason: `Trip cancelled: ${why}`.slice(0, 300), fullRefund: true, tripCancelled: true }, admin);
      done.push({ bookingNo: b.bookingNo, refund: r.refund });
    } catch (e) {
      failed.push({ bookingNo: b.bookingNo, error: e.message });
    }
  }
  // Blocked seats are no longer needed.
  const day = await dayOf(schedule, date);
  if (day?.blocks.length) {
    await Seat.deleteMany({ booking: { $in: day.blocks.map((x) => x._id) } });
    await TripDay.updateOne({ _id: day._id }, { $set: { blocks: [] } });
  }
  return { cancelled: done.length, refunded: Math.round(done.reduce((a, x) => a + (x.refund || 0), 0) * 100) / 100, failed, bookings: done };
}

/** POST – open a cancelled trip again (only the date is re-opened; cancelled bookings stay cancelled). */
async function reopenTrip(scheduleId, date) {
  const schedule = await loadSchedule(scheduleId, date);
  await Schedule.updateOne({ _id: schedule._id }, { $pull: { offDates: date } });
  await TripDay.updateOne({ schedule: schedule._id, travelDate: date }, { $set: { cancelled: false, cancelReason: '', cancelledAt: null } });
  return manifest(scheduleId, date);
}

/** POST – the bus is running late: save it and tell every passenger who has the app. */
async function delayTrip(scheduleId, date, { minutes, note = '' }) {
  const schedule = await loadSchedule(scheduleId, date);
  const m = Math.round(Number(minutes));
  if (!Number.isFinite(m) || m < 0 || m > 1440) throw ApiError.badRequest('Delay must be 0 to 1440 minutes.');
  await TripDay.updateOne(
    { schedule: schedule._id, travelDate: date },
    { $set: { delayMinutes: m, delayNote: String(note).trim().slice(0, 300), delayAt: new Date() }, $setOnInsert: { schedule: schedule._id, travelDate: date } },
    { upsert: true }
  );
  const bookings = await Booking.find({ schedule: schedule._id, travelDate: date, status: 'confirmed' }).lean();
  const { customerAlerts } = require('./notification.service');
  let notified = 0;
  if (m > 0) {
    for (const b of bookings) {
      if (b.user) {
        await customerAlerts.delayed(b, m, String(note).trim());
        notified++;
      }
    }
  }
  // Counter bookings have no app: the admin calls them (phones are in the chart).
  return { delayMinutes: m, notified, toCall: bookings.filter((b) => !b.user).map((b) => ({ bookingNo: b.bookingNo, name: b.contact?.name, phone: b.contact?.phone })) };
}

/** POST – hold seats back (staff, agent, counter quota). They show as booked to customers. */
async function blockSeats(scheduleId, date, { seats, note = '', boardingPoint = '', droppingPoint = '' }, admin) {
  const schedule = await loadSchedule(scheduleId, date);
  const list = [...new Set((seats || []).map((x) => String(x).trim()).filter(Boolean))];
  if (!list.length) throw ApiError.badRequest('Pick at least one seat.');
  const bad = list.filter((x) => !schedule.bus.seatNumbers.includes(x));
  if (bad.length) throw ApiError.badRequest(`Seat(s) ${bad.join(', ')} do not exist on this bus.`);
  const seg = boardingPoint || droppingPoint ? findByStops(schedule.route, boardingPoint, droppingPoint) : inv.wholeSeg(schedule.route);
  const day = await ensureDay(schedule, date);
  const blockId = new mongoose.Types.ObjectId();
  try {
    await mongoose.connection.transaction(async (session) => {
      await inv.reserve({ schedule: schedule._id, travelDate: date, booking: blockId, seats: list, seg, blocked: true }, session);
      await TripDay.updateOne({ _id: day._id }, {
        $push: { blocks: { _id: blockId, seats: list, note: String(note).trim().slice(0, 200), boardingPoint, droppingPoint, by: admin?._id } },
      }, { session });
    });
  } catch (e) {
    if (e.code === 11000) {
      const taken = (await inv.takenSeats(schedule._id, date, seg, list)).seats;
      throw ApiError.conflict(`Seat(s) ${taken.join(', ') || list.join(', ')} are already booked or blocked.`);
    }
    throw e;
  }
  return manifest(scheduleId, date);
}

/** DELETE – release a block. */
async function unblockSeats(scheduleId, date, blockId) {
  const schedule = await loadSchedule(scheduleId, date);
  if (!mongoose.isValidObjectId(blockId)) throw ApiError.notFound('Block not found.');
  await mongoose.connection.transaction(async (session) => {
    await Seat.deleteMany({ booking: blockId }, { session });
    await TripDay.updateOne({ schedule: schedule._id, travelDate: date }, { $pull: { blocks: { _id: blockId } } }, { session });
  });
  return manifest(scheduleId, date);
}

/** PUT – driver / conductor for this trip (null = use the bus's own). */
async function setCrew(scheduleId, date, { driver, conductor }) {
  const schedule = await loadSchedule(scheduleId, date);
  const check = async (id, kind) => {
    if (id === undefined) return undefined;
    if (id === null || id === '') return null;
    if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest(`Choose a valid ${kind}.`);
    const s = await Staff.findOne({ _id: id, kind }).lean();
    if (!s) throw ApiError.badRequest(`That ${kind} does not exist.`);
    if (s.status !== 'active') throw ApiError.badRequest(`${s.name} is not active.`);
    return s._id;
  };
  const set = {};
  const d = await check(driver, 'driver');
  const c = await check(conductor, 'conductor');
  if (d !== undefined) set.driver = d;
  if (c !== undefined) set.conductor = c;
  await TripDay.updateOne({ schedule: schedule._id, travelDate: date }, { $set: set, $setOnInsert: { schedule: schedule._id, travelDate: date } }, { upsert: true });
  return manifest(scheduleId, date);
}

/** POST – mark a passenger boarded / no-show (status null clears it). */
async function markBoarding(scheduleId, date, { booking, seatNo, status }) {
  const schedule = await loadSchedule(scheduleId, date);
  if (!mongoose.isValidObjectId(booking)) throw ApiError.badRequest('Booking is invalid.');
  const b = await Booking.findOne({ _id: booking, schedule: schedule._id, travelDate: date, status: 'confirmed' }).lean();
  if (!b || !b.seats.includes(seatNo)) throw ApiError.badRequest('This passenger is not on this trip.');
  if (status !== null && !['boarded', 'no_show'].includes(status)) throw ApiError.badRequest('status must be boarded, no_show or null.');
  const day = await ensureDay(schedule, date);
  await TripDay.updateOne({ _id: day._id }, { $pull: { boarding: { booking: b._id, seatNo } } });
  if (status) await TripDay.updateOne({ _id: day._id }, { $push: { boarding: { booking: b._id, seatNo, status, at: new Date() } } });
  return { booking, seatNo, status };
}

/** For a customer's ticket: crew phone numbers, delay and cancellation of the day. */
async function ticketInfo(booking) {
  const schedule = await Schedule.findById(booking.schedule).select('bus').lean();
  if (!schedule) return null;
  const day = await dayOf(schedule, booking.travelDate);
  const crew = await crewOf(schedule, day);
  return {
    driver: crew.driver ? { name: crew.driver.name, phone: crew.driver.phone } : null,
    conductor: crew.conductor ? { name: crew.conductor.name, phone: crew.conductor.phone } : null,
    delayMinutes: day?.delayMinutes || 0,
    delayNote: day?.delayNote || '',
    tripCancelled: Boolean(day?.cancelled),
  };
}

/** Blocks of upcoming trips on a route move with the stops, like bookings (see seatInventory.remapRoute). */
async function remapBlocks(route, session) {
  const scheduleIds = await Schedule.find({ route: route._id }).distinct('_id').session(session);
  const days = await TripDay.find({ schedule: { $in: scheduleIds }, travelDate: { $gte: todayIST() }, 'blocks.0': { $exists: true } }).session(session);
  for (const d of days) {
    for (const blk of d.blocks) {
      let seg;
      try {
        seg = blk.boardingPoint || blk.droppingPoint ? findByStops(route, blk.boardingPoint, blk.droppingPoint) : inv.wholeSeg(route);
      } catch {
        seg = inv.wholeSeg(route);
      }
      await Seat.deleteMany({ booking: blk._id }, { session });
      await inv.reserve({ schedule: d.schedule, travelDate: d.travelDate, booking: blk._id, seats: blk.seats, seg, blocked: true }, session);
    }
  }
}

/** GET – every trip running on a date (incl. cancelled ones), with passenger counts. */
async function listTrips(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw ApiError.badRequest('date must be YYYY-MM-DD.');
  const { weekdayOf } = require('../utils/time');
  const schedules = await Schedule.find({ days: weekdayOf(date) })
    .populate('route', 'code fromCity toCity durationMinutes').populate('bus', 'name regNo type seatNumbers').lean();
  const running = schedules.filter((s) => s.route && s.bus && (!s.validFrom || date >= s.validFrom) && (!s.validTo || date <= s.validTo)
    && (s.status === 'active' || (s.offDates || []).includes(date)));
  const ids = running.map((s) => s._id);
  const [counts, days] = await Promise.all([
    Booking.aggregate([
      { $match: { schedule: { $in: ids }, travelDate: date, status: 'confirmed' } },
      { $group: { _id: '$schedule', passengers: { $sum: { $size: '$passengers' } }, bookings: { $sum: 1 } } },
    ]),
    TripDay.find({ schedule: { $in: ids }, travelDate: date }).lean(),
  ]);
  const countOf = new Map(counts.map((c) => [String(c._id), c]));
  const dayOfId = new Map(days.map((d) => [String(d.schedule), d]));
  return running
    .map((s) => {
      const c = countOf.get(String(s._id));
      const d = dayOfId.get(String(s._id));
      return {
        scheduleId: s._id, travelDate: date, departureTime: s.departureTime,
        route: s.route, bus: { _id: s.bus._id, name: s.bus.name, regNo: s.bus.regNo, type: s.bus.type, totalSeats: s.bus.seatNumbers.length },
        passengers: c?.passengers || 0, bookings: c?.bookings || 0,
        blockedSeats: [...new Set((d?.blocks || []).flatMap((x) => x.seats))].length,
        cancelled: Boolean(d?.cancelled) || (s.offDates || []).includes(date),
        delayMinutes: d?.delayMinutes || 0,
      };
    })
    .sort((a, b) => a.departureTime.localeCompare(b.departureTime));
}

module.exports = { listTrips, manifest, cancelTrip, reopenTrip, delayTrip, blockSeats, unblockSeats, setCrew, markBoarding, ticketInfo, crewOf, remapBlocks };
