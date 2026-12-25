const Booking = require('../models/Booking');
const { busStats, busSummary } = require('./rating.service');
const Seat = require('../models/Seat');
const ApiError = require('../utils/ApiError');
const { AMENITIES } = require('../utils/constants');
const { addDays, istToDate } = require('../utils/time');
const { getSettingsDoc } = require('./settings.service');
const { searchTrips, loadTrip } = require('./booking.service');
const { activeHolds, HOLD_MINUTES } = require('./seatLock.service');
const { onLegs, seatsBesideLadies } = require('./seatInventory.service');
const { layoutFor, isMixedType, isSleeperType } = require('../utils/seatLayout');
const { stopsOf, findByStops, canBoard, canDrop, leaveMin, describe } = require('../utils/segment');
const { priceSegment, rulesForDate } = require('./pricing.service');

/* Customer app / website: bus search, trip details and the seat map. No login needed. */

const SORTS = ['price_asc', 'price_desc', 'departure', 'departure_late', 'rating', 'seats'];
// Departure windows used by the filter sheet (IST hours).
const SLOTS = { early: [0, 6], morning: [6, 12], afternoon: [12, 18], night: [18, 24] };
// Names the app uses for some amenities.
const AMENITY_ALIAS = { charging: 'Charging Port', water: 'Water Bottle', tv: 'TV / Entertainment', wifi: 'Wi-Fi' };

const isAc = (type) => !/Non-AC/i.test(type);
const minutesOf = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const clockAt = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

function list(v) {
  if (v === undefined || v === '') return [];
  return (Array.isArray(v) ? v : String(v).split(',')).map((x) => String(x).trim()).filter(Boolean);
}
function num(v, label) {
  if (v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw ApiError.badRequest(`${label} must be a number.`);
  return n;
}
function oneOfList(v, allowed, label) {
  const vals = list(v).map((x) => x.toLowerCase());
  const bad = vals.filter((x) => !allowed.includes(x));
  if (bad.length) throw ApiError.badRequest(`${label} must be one of: ${allowed.join(', ')}.`);
  return vals;
}

/** Turns query parameters into checked filters. */
function parseFilters(q) {
  const amenities = list(q.amenities).map((a) => {
    const name = AMENITY_ALIAS[a.toLowerCase()] || AMENITIES.find((x) => x.toLowerCase() === a.toLowerCase());
    if (!name) throw ApiError.badRequest(`Unknown amenity "${a}".`);
    return name;
  });
  const f = {
    ac: oneOfList(q.ac, ['ac', 'non_ac'], 'ac'),
    seat: oneOfList(q.seat, ['sleeper', 'seater'], 'seat'),
    departure: oneOfList(q.departure, Object.keys(SLOTS), 'departure'),
    amenities,
    minPrice: num(q.minPrice, 'minPrice'),
    maxPrice: num(q.maxPrice, 'maxPrice'),
    minRating: num(q.minRating, 'minRating'),
    operator: q.operator ? String(q.operator).trim().slice(0, 100).toLowerCase() : '',
    sort: q.sort ? String(q.sort) : 'departure',
  };
  if (!SORTS.includes(f.sort)) throw ApiError.badRequest(`sort must be one of: ${SORTS.join(', ')}.`);
  if (f.minPrice !== null && f.maxPrice !== null && f.minPrice > f.maxPrice) throw ApiError.badRequest('minPrice cannot be more than maxPrice.');
  return f;
}

/** One search result card, in the shape the app's bus list needs. */
function card(t) {
  const total = t.seats.total;
  const left = t.seats.available;
  return {
    scheduleId: t.scheduleId,
    travelDate: t.travelDate,
    operator: t.operator,
    bus: { _id: t.bus._id, name: t.bus.name, type: t.bus.type, amenities: t.bus.amenities, imageUrl: t.bus.imageUrl || '' },
    route: t.route,
    // At the customer's boarding / dropping stop (may be midway on the route).
    departureTime: t.departureTime,
    departureDayOffset: t.departureDayOffset,
    departureDate: addDays(t.travelDate, t.departureDayOffset),
    arrivalTime: t.arrivalTime,
    arrivalDayOffset: t.arrivalDayOffset,
    arrivalDate: addDays(t.travelDate, t.arrivalDayOffset),
    durationMinutes: t.durationMinutes,
    busDepartureTime: t.busDepartureTime,
    boardingPoint: t.segment.boarding,
    droppingPoint: t.segment.dropping,
    price: t.seatFare, // per seat, before GST / fee / coupon
    sleeperPrice: t.sleeperFare, // per berth on Seater + Sleeper buses, else null
    baseFare: t.baseFare,
    fareRule: t.fareRule,
    seatsLeft: left,
    totalSeats: total,
    isAc: isAc(t.bus.type),
    isSleeper: isSleeperType(t.bus.type) || isMixedType(t.bus.type),
    isSeater: !isSleeperType(t.bus.type),
    isMixed: isMixedType(t.bus.type),
    fillingFast: left > 0 && left <= Math.max(5, Math.ceil(total * 0.2)),
    popular: total > 0 && t.seats.booked / total >= 0.5,
    rating: null, // filled from trip ratings (per bus)
    ratingCount: 0,
  };
}

function matches(c, f) {
  if (f.ac.length && !f.ac.includes(c.isAc ? 'ac' : 'non_ac')) return false;
  if (f.seat.length && !f.seat.some((k) => (k === 'sleeper' ? c.isSleeper : c.isSeater))) return false;
  if (f.minPrice !== null && c.price < f.minPrice) return false;
  if (f.maxPrice !== null && c.price > f.maxPrice) return false;
  if (f.minRating !== null && !(c.rating >= f.minRating)) return false;
  if (f.amenities.length && !f.amenities.every((a) => c.bus.amenities.includes(a))) return false;
  if (f.operator && !c.operator.name.toLowerCase().includes(f.operator)) return false;
  if (f.departure.length) {
    const h = Number(c.departureTime.slice(0, 2));
    if (!f.departure.some((s) => h >= SLOTS[s][0] && h < SLOTS[s][1])) return false;
  }
  return true;
}

const SORTERS = {
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  departure: (a, b) => a.departureTime.localeCompare(b.departureTime),
  departure_late: (a, b) => b.departureTime.localeCompare(a.departureTime),
  rating: (a, b) => (b.rating ?? -1) - (a.rating ?? -1),
  seats: (a, b) => b.seatsLeft - a.seatsLeft,
};

/** GET /public/trips?from=&to=&date=&ac=&seat=&departure=&amenities=&minPrice=&maxPrice=&minRating=&sort= */
/** First date after `date` (≤ 14 days) with a bus between the two places that can still be booked. */
async function nextRunDate(from, to, date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  for (let k = 1; k <= 14; k++) {
    const d = addDays(date, k);
    const { items } = await searchTrips({ from, to, date: d });
    if (items.some((x) => x.seats?.available > 0)) return d;
  }
  return null;
}

async function search(q) {
  if (!q.from || !q.to) throw ApiError.badRequest('Choose both "from" and "to" cities.');
  if (String(q.from).trim().toLowerCase() === String(q.to).trim().toLowerCase()) throw ApiError.badRequest('From and To cannot be the same city.');
  const f = parseFilters(q);
  const { items, pricing } = await searchTrips({ from: q.from, to: q.to, date: q.date });
  const all = items.map(card);
  const stats = await busStats([...new Set(all.map((c) => String(c.bus._id)))]);
  all.forEach((c) => Object.assign(c, stats.get(String(c.bus._id)) || {}));
  const shown = all.filter((c) => matches(c, f)).sort((a, b) => SORTERS[f.sort](a, b) || a.departureTime.localeCompare(b.departureTime));
  const prices = all.flatMap((c) => (c.sleeperPrice ? [c.price, c.sleeperPrice] : [c.price]));
  return {
    items: shown,
    total: all.length,
    // No bus at all that day: the next date (within 14 days) a bus runs on this route, for a "try this date" hint.
    nextDate: all.length ? null : await nextRunDate(q.from, q.to, q.date),
    // What the filter sheet can offer for this search.
    facets: {
      priceMin: prices.length ? Math.min(...prices) : 0,
      priceMax: prices.length ? Math.max(...prices) : 0,
      amenities: AMENITIES.filter((a) => all.some((c) => c.bus.amenities.includes(a))),
      operators: [...new Set(all.map((c) => c.operator.name))].sort(),
      ac: all.filter((c) => c.isAc).length,
      nonAc: all.filter((c) => !c.isAc).length,
      sleeper: all.filter((c) => c.isSleeper).length,
      seater: all.filter((c) => c.isSeater).length,
    },
    pricing,
  };
}

/**
 * Every boarding / dropping point of the route with its clock time.
 * `index` is the stop's place on the route: a dropping point must have a higher index than the boarding point.
 * `selected` = the stops of the searched part of the route.
 */
function points(route, departureTime, travelDate, segment) {
  const gone = (Date.now() - istToDate(travelDate, departureTime)) / 60000; // minutes since the bus started
  const dep = minutesOf(departureTime);
  const stops = stopsOf(route);
  const last = stops.length - 1;
  // Boarding: when the bus leaves the stop. Dropping: when it reaches it.
  const at = (k, leave) => {
    const m = dep + (k === last ? route.durationMinutes : leave ? leaveMin(stops[k]) : (stops[k].offsetMinutes || 0));
    return { time: clockAt(m), dayOffset: Math.floor(m / 1440), date: addDays(travelDate, Math.floor(m / 1440)) };
  };
  const shape = (s, k, leave) => ({
    name: s.name, city: s.city || '', index: k, address: s.address || '', phone: s.phone || '', mapUrl: s.mapUrl || '',
    haltMinutes: k > 0 && k < last ? s.haltMinutes || 0 : 0,
    ...(s.haltMinutes && k > 0 && k < last ? { arriveTime: clockAt(dep + (s.offsetMinutes || 0)), leaveTime: clockAt(dep + leaveMin(s)) } : {}),
    ...at(k, leave),
  });
  return {
    boarding: stops.map((s, k) => (canBoard(s) && k < last && leaveMin(s) > gone ? shape(s, k, true) : null)).filter(Boolean),
    dropping: stops.map((s, k) => (canDrop(s) && k > 0 ? shape(s, k, false) : null)).filter(Boolean),
    selected: segment ? { boarding: segment.boarding, dropping: segment.dropping } : null,
  };
}

/**
 * Seat / berth fare of every boarding → dropping pair, so the app shows the right fare the moment the customer
 * picks other stops (same pricing as search; the checkout quote is still the final word).
 */
function fareTable({ schedule, route, bus, operator }, date, booked, rules, dynamic) {
  const stops = stopsOf(route);
  const last = stops.length - 1;
  const out = [];
  for (let i = 0; i < last; i++) {
    if (!canBoard(stops[i])) continue;
    for (let j = i + 1; j <= last; j++) {
      if (!canDrop(stops[j])) continue;
      const p = priceSegment({ schedule, routeId: route._id, operatorId: operator._id, bus, travelDate: date, booked, seg: describe(route, { i, j }) }, rules, dynamic);
      out.push({ from: i, to: j, seat: p.seatFare, sleeper: p.sleeperFare });
    }
  }
  return out;
}

/** Finds one trip in today's search results (same pricing and seat counts as the list), for the chosen stops. */
async function findTrip(scheduleId, date, stops = {}) {
  const trip = await loadTrip(scheduleId, date, stops); // checks the trip is bookable
  findByStops(trip.route, stops.boarding, stops.dropping); // clear error for a bad stop name
  const { items, pricing } = await searchTrips({ route: String(trip.route._id), date, boarding: stops.boarding, dropping: stops.dropping });
  const t = items.find((x) => String(x.scheduleId) === String(scheduleId));
  if (!t) throw ApiError.badRequest('This trip is not available for booking.');
  return { trip, t, pricing };
}

/** GET /public/trips/:scheduleId?date=&boarding=&dropping= – everything the Bus Details screen shows. */
async function details(scheduleId, date, stops = {}) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw ApiError.badRequest('date must be YYYY-MM-DD.');
  const { trip, t, pricing } = await findTrip(scheduleId, date, stops);
  const { bus } = trip;
  const [settings, ratings, rules] = await Promise.all([getSettingsDoc(), busSummary(bus._id), rulesForDate(date)]);
  return {
    ...card(t),
    rating: ratings.average,
    ratingCount: ratings.count,
    bus: {
      _id: bus._id, name: bus.name, type: bus.type, amenities: bus.amenities, model: bus.model, year: bus.year || null,
      description: bus.description, gpsTracking: bus.gpsTracking, images: bus.imageUrl ? [bus.imageUrl] : [],
    },
    points: points(trip.route, trip.schedule.departureTime, date, t.segment),
    fares: fareTable(trip, date, t.seats?.booked || 0, rules, settings.dynamicPricing),
    policies: {
      cancellationCutoffHours: settings.cancellationCutoffHours,
      maxSeatsPerBooking: settings.maxSeatsPerBooking,
      seatHoldMinutes: HOLD_MINUTES,
    },
    ratings,
    pricing,
  };
}

/**
 * GET /public/trips/:scheduleId/seats?date= – the seat map with decks.
 * status: available | booked | held (someone is paying) | mine (held by the signed-in customer).
 * ladies: the booked seat is taken by a woman (shown as a Ladies seat).
 */
async function seats(scheduleId, date, userId = null, stops = {}) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw ApiError.badRequest('date must be YYYY-MM-DD.');
  const { trip, t, pricing } = await findTrip(scheduleId, date, stops);
  // Only what is busy on the customer's part of the route: a seat sold Laukaha → Purnia is free from Purnia on.
  const seg = findByStops(trip.route, stops.boarding, stops.dropping);
  const [taken, holds] = await Promise.all([
    Seat.find({ schedule: trip.schedule._id, travelDate: date, ...onLegs(seg) }).select('seatNo booking blocked').lean(),
    activeHolds(trip.schedule._id, date, seg),
  ]);
  const bookings = await Booking.find({ _id: { $in: [...new Set(taken.map((x) => String(x.booking)))] }, status: 'confirmed' }).select('passengers.seatNo passengers.gender').lean();
  const booked = new Set(taken.map((x) => x.seatNo));
  const blocked = new Set(taken.filter((x) => x.blocked).map((x) => x.seatNo));
  // Free seats beside a woman: shown as Ladies seats (a man cannot book them when the rule is on).
  const settings = await require('./settings.service').getSettingsDoc();
  const besideLady = settings.ladiesSeatRule === false ? new Set() : await seatsBesideLadies(trip.bus, booked, bookings);
  const female = new Set(bookings.flatMap((b) => b.passengers.filter((p) => p.gender === 'female').map((p) => p.seatNo)));
  const holdOf = new Map(holds.map((h) => [h.seatNo, h]));
  const status = (no) => {
    if (booked.has(no)) return 'booked';
    const h = holdOf.get(no);
    if (h) return userId && String(h.user) === String(userId) ? 'mine' : 'held';
    return 'available';
  };
  const layout = layoutFor(trip.bus);
  layout.decks.forEach((d) => d.seats.forEach((s) => {
    s.status = status(s.seatNo);
    s.ladies = (s.status === 'booked' && female.has(s.seatNo)) || besideLady.has(s.seatNo);
    s.ladiesOnly = besideLady.has(s.seatNo); // free, but only for a woman
    s.price = s.kind === 'sleeper' && t.sleeperFare ? t.sleeperFare : t.seatFare;
  }));
  const mine = holds.filter((h) => userId && String(h.user) === String(userId));
  return {
    scheduleId: trip.schedule._id,
    travelDate: date,
    ...layout,
    price: t.seatFare,
    sleeperPrice: t.sleeperFare,
    boardingPoint: t.segment.boarding,
    droppingPoint: t.segment.dropping,
    seatsLeft: t.seats.available,
    maxSeatsPerBooking: pricing.maxSeatsPerBooking,
    myHold: mine.length ? { seats: mine.map((h) => h.seatNo).sort(), expiresAt: mine[0].expiresAt } : null,
    pricing,
  };
}

module.exports = { search, details, seats, parseFilters };
