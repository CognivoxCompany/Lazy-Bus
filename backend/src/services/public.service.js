const Route = require('../models/Route');
const Schedule = require('../models/Schedule');
const Booking = require('../models/Booking');
const Bus = require('../models/Bus');
const { todayIST } = require('../utils/time');
const STATE_CITIES = require('../data/stateCities');
const { stopsOf, canBoard, canDrop } = require('../utils/segment');

/** Active schedules that have not ended yet. */
const liveSchedules = () => ({
  status: 'active',
  $or: [{ validTo: { $exists: false } }, { validTo: null }, { validTo: '' }, { validTo: { $gte: todayIST() } }],
});

/** Cities customers can search: only from active routes that have at least one live schedule. */
async function liveRoutes() {
  const routeIds = await Schedule.distinct('route', liveSchedules());
  return Route.find({ _id: { $in: routeIds }, status: 'active' }).select('code fromCity toCity distanceKm durationMinutes stops').lean();
}

/**
 * Places customers can search: route end cities and every boarding / dropping stop on the way.
 * pairs = every (from, to) the app can offer, the "to" always later on the same route.
 */
async function cities() {
  const routes = await liveRoutes();
  const from = new Map();
  const to = new Map();
  const pairs = new Map();
  const add = (m, name) => { const n = String(name || '').trim(); if (n && !m.has(n.toLowerCase())) m.set(n.toLowerCase(), n); };
  routes.forEach((r) => {
    const stops = stopsOf(r);
    const last = stops.length - 1;
    // Names a stop can be searched by: its own name, plus the route's end city for the first / last stop.
    const names = stops.map((st, k) => [st.name, k === 0 ? r.fromCity : null, k === last ? r.toCity : null].filter(Boolean));
    stops.forEach((st, i) => {
      if (!canBoard(st) || i === last) return;
      names[i].forEach((n) => add(from, n));
      for (let j = i + 1; j < stops.length; j++) {
        if (!canDrop(stops[j])) continue;
        names[j].forEach((m) => {
          add(to, m);
          names[i].forEach((n) => {
            if (n.toLowerCase() !== m.toLowerCase()) pairs.set(`${n.toLowerCase()}|${m.toLowerCase()}`, { from: n, to: m });
          });
        });
      }
    });
  });
  const sort = (m) => [...m.values()].sort((x, y) => x.localeCompare(y));
  return { from: sort(from), to: sort(to), pairs: [...pairs.values()] };
}

/** Home cards for these routes: lowest fare, trips, bookings in the last 90 days and a bus photo. */
async function routeCards(routes) {
  if (!routes.length) return [];
  const ids = routes.map((r) => r._id);
  const since = new Date(Date.now() - 90 * 86400 * 1000);
  const [counts, fares] = await Promise.all([
    Booking.aggregate([
      { $match: { route: { $in: ids }, status: 'confirmed', createdAt: { $gte: since } } },
      { $group: { _id: '$route', n: { $sum: 1 } } },
    ]),
    Schedule.aggregate([
      { $match: { ...liveSchedules(), route: { $in: ids } } },
      { $sort: { baseFare: 1 } },
      { $group: { _id: '$route', minFare: { $min: '$baseFare' }, trips: { $sum: 1 }, buses: { $push: '$bus' } } },
    ]),
  ]);
  const n = new Map(counts.map((c) => [String(c._id), c.n]));
  const f = new Map(fares.map((x) => [String(x._id), x]));
  // Card photo: the first bus on the route (cheapest trip first) that has a photo, set in admin → Buses.
  const photos = new Map(
    (await Bus.find({ _id: { $in: fares.flatMap((x) => x.buses) }, imageUrl: { $nin: [null, ''] } }).select('imageUrl').lean())
      .map((b) => [String(b._id), b.imageUrl]),
  );
  const photoFor = (routeId) => (f.get(routeId)?.buses || []).map((id) => photos.get(String(id))).find(Boolean) || null;
  return routes.map((r) => ({
    _route: r,
    from: r.fromCity, to: r.toCity, distanceKm: r.distanceKm || null, durationMinutes: r.durationMinutes || null,
    fromFare: f.get(String(r._id))?.minFare || null, departures: f.get(String(r._id))?.trips || 0, bookings: n.get(String(r._id)) || 0,
    imageUrl: photoFor(String(r._id)),
  }));
}
// Booking counts and the raw route stay private.
const publicCard = ({ bookings, _route, ...rest }) => rest;

/** Up to 6 routes for the home page: most booked in the last 90 days, then the rest; with the lowest base fare. */
async function popularRoutes() {
  const cards = await routeCards(await liveRoutes());
  return cards
    .sort((a, b) => b.bookings - a.bookings || b.departures - a.departures || a.from.localeCompare(b.from))
    .slice(0, 6)
    .map(publicCard);
}

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9ऀ-ॿ ]+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Routes near the customer's address, for "Recommended for you" on the home page.
 * places = what the customer saved: city, area / street, landmark, state (any order, any case).
 * A route matches when it starts in that city, or one of its boarding stops is in that city
 * or carries the same area / landmark name. Best matches first; up to 6.
 */
async function recommendedRoutes(places = []) {
  const wanted = [...new Set(places.map(norm).filter((p) => p.length >= 3))].slice(0, 8);
  if (!wanted.length) return [];
  const has = (text, p) => {
    const t = norm(text);
    return t && (t === p || ` ${t} `.includes(` ${p} `) || ` ${p} `.includes(` ${t} `));
  };
  const stateCities = new Set(wanted.flatMap((p) => STATE_CITIES[p] || []));
  const scored = [];
  for (const r of await liveRoutes()) {
    let score = 0;
    let near = null;
    if (wanted.some((p) => has(r.fromCity, p))) { score = 3; near = r.fromCity; }
    for (const s of r.stops || []) {
      if (s.type === 'dropping') continue;
      const byCity = wanted.some((p) => has(s.city, p));
      const byName = wanted.some((p) => has(s.name, p));
      const sc = (byName ? 2 : 0) + (byCity ? 2 : 0);
      if (sc > 0 && (sc > score || !near)) { score = Math.max(score, sc); near = s.name; }
    }
    // Same state only: a route that starts (or ends) in a main city of the customer's state.
    if (!score && stateCities.size) {
      if (stateCities.has(norm(r.fromCity))) { score = 1; near = r.fromCity; } else if (stateCities.has(norm(r.toCity))) { score = 0.5; near = r.toCity; }
    }
    if (score > 0) scored.push({ r, score, near });
  }
  if (!scored.length) return [];
  const cards = await routeCards(scored.map((x) => x.r));
  const info = new Map(scored.map((x) => [String(x.r._id), x]));
  return cards
    .map((c) => ({ ...c, score: info.get(String(c._route._id)).score, nearStop: info.get(String(c._route._id)).near }))
    .sort((a, b) => b.score - a.score || b.bookings - a.bookings || b.departures - a.departures)
    .slice(0, 6)
    .map(({ score, ...c }) => publicCard(c));
}

module.exports = { cities, popularRoutes, recommendedRoutes };
