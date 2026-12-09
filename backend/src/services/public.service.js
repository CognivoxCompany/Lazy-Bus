const Route = require('../models/Route');
const Schedule = require('../models/Schedule');
const Booking = require('../models/Booking');
const Bus = require('../models/Bus');
const { todayIST } = require('../utils/time');

/** Active schedules that have not ended yet. */
const liveSchedules = () => ({
  status: 'active',
  $or: [{ validTo: { $exists: false } }, { validTo: null }, { validTo: '' }, { validTo: { $gte: todayIST() } }],
});

/** Cities customers can search: only from active routes that have at least one live schedule. */
async function liveRoutes() {
  const routeIds = await Schedule.distinct('route', liveSchedules());
  return Route.find({ _id: { $in: routeIds }, status: 'active' }).select('code fromCity toCity distanceKm durationMinutes').lean();
}

async function cities() {
  const routes = await liveRoutes();
  const sort = (a) => [...new Set(a)].sort((x, y) => x.localeCompare(y));
  return {
    from: sort(routes.map((r) => r.fromCity)),
    to: sort(routes.map((r) => r.toCity)),
    pairs: routes.map((r) => ({ from: r.fromCity, to: r.toCity })),
  };
}

/** Up to 6 routes for the home page: most booked in the last 90 days, then the rest; with the lowest base fare. */
async function popularRoutes() {
  const routes = await liveRoutes();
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
  return routes
    .map((r) => ({
      from: r.fromCity, to: r.toCity, distanceKm: r.distanceKm || null, durationMinutes: r.durationMinutes || null,
      fromFare: f.get(String(r._id))?.minFare || null, departures: f.get(String(r._id))?.trips || 0, bookings: n.get(String(r._id)) || 0,
      imageUrl: photoFor(String(r._id)),
    }))
    .sort((a, b) => b.bookings - a.bookings || b.departures - a.departures || a.from.localeCompare(b.from))
    .slice(0, 6)
    .map(({ bookings, ...rest }) => rest); // booking counts stay private
}

module.exports = { cities, popularRoutes };
