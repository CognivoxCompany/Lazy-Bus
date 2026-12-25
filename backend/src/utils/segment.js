const ApiError = require('./ApiError');

/*
 * A customer may ride only part of a route: board at one stop and get off at a later one.
 * Each stop keeps `offsetMinutes` (time after departure) and `fare` (₹ from the first stop).
 * The fare for a part of the route is the schedule's fare × (fare at drop − fare at board) / fare at the last stop,
 * so when the schedule fare equals the last stop's fare, Khutauna → Delhi is exactly 1200 − 50 = ₹1150.
 * Without stop fares the whole schedule fare is charged.
 */

const norm = (v) => String(v || '').trim().toLowerCase();

/** The route's stops; a route without stops is just its two end cities. */
function stopsOf(route) {
  if (route.stops?.length) return route.stops;
  return [
    { name: route.fromCity, city: route.fromCity, type: 'boarding', offsetMinutes: 0, fare: 0 },
    { name: route.toCity, city: route.toCity, type: 'dropping', offsetMinutes: route.durationMinutes, fare: 0 },
  ];
}

/** Minutes after departure when the bus LEAVES a stop (reaches it at offsetMinutes, then waits haltMinutes). */
const leaveMin = (s) => (s.offsetMinutes || 0) + (s.haltMinutes || 0);

const canBoard = (s) => s.type !== 'dropping';
const canDrop = (s) => s.type !== 'boarding';

/** Does a searched place ("Delhi", "Khutauna") name this stop? Stop name, stop city, or the route's end city. */
function placeIs(route, stops, i, place) {
  const p = norm(place);
  if (!p) return false;
  const s = stops[i];
  if (norm(s.name) === p || norm(s.city) === p) return true;
  if (i === 0 && norm(route.fromCity) === p) return true;
  if (i === stops.length - 1 && norm(route.toCity) === p) return true;
  return false;
}

/**
 * First boarding stop for `from` with a dropping stop for `to` after it: { i, j } or null.
 * `gone` = minutes since the bus started: stops it has already left are skipped.
 */
function findByPlaces(route, from, to, gone = -1) {
  const stops = stopsOf(route);
  for (let i = 0; i < stops.length; i++) {
    if (!canBoard(stops[i]) || leaveMin(stops[i]) <= gone || !placeIs(route, stops, i, from)) continue;
    for (let j = i + 1; j < stops.length; j++) {
      if (canDrop(stops[j]) && placeIs(route, stops, j, to)) return { i, j };
    }
  }
  return null;
}

/**
 * Indices for chosen boarding / dropping stop names (empty = first boarding / last dropping stop).
 * Throws when a name is not on the route or the drop is not after the board.
 */
function findByStops(route, boarding, dropping) {
  const stops = stopsOf(route);
  const idx = (name, kind) => {
    const ok = kind === 'boarding' ? canBoard : canDrop;
    if (!name) {
      const list = stops.map((s, k) => (ok(s) ? k : -1)).filter((k) => k >= 0);
      return kind === 'boarding' ? list[0] : list[list.length - 1];
    }
    // The stop with exactly this name first; a city name only when no stop is called that.
    let k = stops.findIndex((s) => ok(s) && norm(s.name) === norm(name));
    if (k < 0) k = stops.findIndex((s, n) => ok(s) && placeIs(route, stops, n, name));
    if (k < 0) throw ApiError.badRequest(`"${name}" is not a ${kind} point on this route.`);
    return k;
  };
  const i = idx(boarding, 'boarding');
  const j = idx(dropping, 'dropping');
  if (i === undefined || j === undefined) throw ApiError.badRequest('This route has no boarding or dropping point.');
  if (j <= i) throw ApiError.badRequest('Dropping point must come after the boarding point.');
  return { i, j };
}

/** Share of the whole-route fare for stops i → j (1 when the route has no stop fares). */
function fareShare(route, i, j) {
  const stops = stopsOf(route);
  const last = Number(stops[stops.length - 1].fare) || 0;
  if (last <= 0) return 1;
  const part = (Number(stops[j].fare) || 0) - (Number(stops[i].fare) || 0);
  return part > 0 ? part / last : 1;
}

/** Part fare in whole rupees (at least ₹1). */
const partFare = (fullFare, share) => (fullFare ? Math.max(1, Math.round(fullFare * share)) : fullFare);

/** Everything about one part of a route: names, minutes after departure, fare share. */
function describe(route, { i, j }) {
  const stops = stopsOf(route);
  const a = stops[i];
  const b = stops[j];
  const fromMin = leaveMin(a); // the customer boards when the bus leaves
  // The last stop is where the journey ends: its time is the route's duration.
  const toMin = j === stops.length - 1 ? route.durationMinutes : (b.offsetMinutes || 0);
  return {
    i, j,
    boarding: a.name,
    dropping: b.name,
    fromMinutes: fromMin,
    toMinutes: Math.max(toMin, fromMin),
    share: fareShare(route, i, j),
    whole: i === 0 && j === stops.length - 1,
  };
}

module.exports = { leaveMin, stopsOf, findByPlaces, findByStops, fareShare, partFare, describe, canBoard, canDrop, norm };
