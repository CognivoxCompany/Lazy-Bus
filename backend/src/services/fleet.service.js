const Operator = require('../models/Operator');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Schedule = require('../models/Schedule');
const Booking = require('../models/Booking');
const Staff = require('../models/Staff');
const ApiError = require('../utils/ApiError');
const { makeCrud } = require('./crud.service');
const { enumFilter, escapeRegex, searchFilter } = require('../utils/query');
const { OPERATOR_STATUS, BUS_STATUS, BUS_TYPES, ROUTE_STATUS, SCHEDULE_STATUS, TIMEZONE } = require('../utils/constants');
const mongoose = require('mongoose');
const { remapRoute } = require('./seatInventory.service');
const { todayIST, istToDate, addDays } = require('../utils/time');
const { uploadImage, destroyImage } = require('./media.service');
const { logBaseFare } = require('./pricing.service');
const { isMixedType } = require('../utils/seatLayout');
const { clashDays, selfClash } = require('../utils/busClash');

const countBy = (rows) => Object.fromEntries(rows.map((r) => [String(r._id), r.n]));
async function statusSummary(Model, statuses) {
  const by = countBy(await Model.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]));
  const out = { total: 0 };
  statuses.forEach((st) => { out[st] = by[st] || 0; out.total += out[st]; });
  return out;
}

/** Per-operator fleet size, routes served and last-30-day booking revenue (net of refunds). */
async function decorateOperators(items) {
  if (!items.length) return items;
  const ids = items.map((o) => o._id);
  const since = istToDate(addDays(todayIST(), -29));
  const [buses, routes, revenue] = await Promise.all([
    Bus.aggregate([{ $match: { operator: { $in: ids } } }, { $group: { _id: '$operator', n: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } } } }]),
    Schedule.aggregate([{ $match: { operator: { $in: ids } } }, { $group: { _id: '$operator', routes: { $addToSet: '$route' } } }]),
    Booking.aggregate([
      { $match: { operator: { $in: ids }, createdAt: { $gte: since } } },
      { $group: { _id: '$operator', bookings: { $sum: 1 }, net: { $sum: { $subtract: ['$fare.total', { $ifNull: ['$cancellation.refundAmount', 0] }] } } } },
    ]),
  ]);
  const b = Object.fromEntries(buses.map((r) => [String(r._id), r]));
  const rt = Object.fromEntries(routes.map((r) => [String(r._id), r.routes.length]));
  const rv = Object.fromEntries(revenue.map((r) => [String(r._id), r]));
  return items.map((o) => {
    const k = String(o._id);
    return {
      ...o,
      stats: {
        buses: b[k]?.n || 0,
        activeBuses: b[k]?.active || 0,
        routes: rt[k] || 0,
        bookings30d: rv[k]?.bookings || 0,
        revenue30d: Math.round((rv[k]?.net || 0) * 100) / 100,
      },
    };
  });
}

/* ---------------- Operators ---------------- */
const operators = makeCrud({
  Model: Operator,
  label: 'Operator',
  searchFields: ['name', 'ownerName', 'city', 'phone', 'email'],
  sort: { name: 1 },
  filters: (q) => {
    const status = enumFilter(q.status, OPERATOR_STATUS, 'Status');
    return status ? { status } : {};
  },
  duplicateMessage: 'An operator with this name already exists.',
  decorate: decorateOperators,
  summary: async () => ({ ...(await statusSummary(Operator, OPERATOR_STATUS)), fleet: await Bus.countDocuments() }),
  async beforeDelete(op) {
    if (await Bus.exists({ operator: op._id })) {
      throw ApiError.conflict('This operator still has buses. Remove or reassign them first, or mark the operator suspended.');
    }
    if (await Staff.exists({ operator: op._id })) {
      throw ApiError.conflict('This operator still has drivers or conductors. Remove them first, or mark the operator suspended.');
    }
  },
});

/* ---------------- Buses ---------------- */
const buses = makeCrud({
  Model: Bus,
  label: 'Bus',
  searchFields: ['name', 'regNo', 'model'],
  populate: [{ path: 'operator', select: 'name status' }],
  filters: (q) => {
    const f = {};
    const status = enumFilter(q.status, BUS_STATUS, 'Status');
    const type = enumFilter(q.type, BUS_TYPES, 'Type');
    if (status) f.status = status;
    if (type) f.type = type;
    if (q.operator) f.operator = q.operator;
    return f;
  },
  duplicateMessage: 'A bus with this registration number already exists.',
  summary: () => statusSummary(Bus, BUS_STATUS),
  async beforeWrite(bus) {
    if (bus.isModified('operator')) {
      const op = await Operator.findById(bus.operator).lean();
      if (!op) throw ApiError.badRequest('Selected operator does not exist.');
      if (op.status === 'suspended') throw ApiError.badRequest('Cannot assign a bus to a suspended operator.');
    }
    if (!bus.isNew && (bus.isModified('totalSeats') || bus.isModified('sleeperSeats') || bus.isModified('type'))) {
      const upcoming = await Booking.exists({ bus: bus._id, status: 'confirmed', travelDate: { $gte: todayIST() } });
      if (upcoming) throw ApiError.conflict('Bus type or seat count cannot change while this bus has upcoming bookings.');
    }
    // Keep schedules' operator in sync when a bus moves to another operator.
    if (!bus.isNew && bus.isModified('operator')) {
      await Schedule.updateMany({ bus: bus._id }, { $set: { operator: bus.operator } });
      await Staff.updateMany({ bus: bus._id, operator: { $ne: bus.operator } }, { $set: { bus: null } });
    }
  },
  async beforeDelete(bus) {
    if (await Schedule.exists({ bus: bus._id })) {
      throw ApiError.conflict('This bus is used in schedules. Delete those schedules first, or mark the bus inactive.');
    }
    if (await Booking.exists({ bus: bus._id })) {
      throw ApiError.conflict('This bus has booking history and cannot be deleted. Mark it inactive instead.');
    }
    await Staff.updateMany({ bus: bus._id }, { $set: { bus: null } }); // crew becomes unassigned
  },
});

const BUS_IMAGE_FOLDER = 'lazybus/buses';

async function setBusImage(id, file) {
  if (!file) throw ApiError.badRequest('Image file is required (field name: "image").');
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Bus not found.');
  const bus = await Bus.findById(id).select('+imagePublicId');
  if (!bus) throw ApiError.notFound('Bus not found.');
  const result = await uploadImage(file.buffer, {
    folder: BUS_IMAGE_FOLDER,
    publicId: `${bus._id}-${Date.now()}`,
    transformation: [{ width: 1280, height: 720, crop: 'limit' }],
  });
  const old = bus.imagePublicId;
  bus.imageUrl = result.secure_url;
  bus.imagePublicId = result.public_id;
  await bus.save();
  await destroyImage(old);
  return buses.get(bus._id);
}

async function removeBusImage(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Bus not found.');
  const bus = await Bus.findById(id).select('+imagePublicId');
  if (!bus) throw ApiError.notFound('Bus not found.');
  const old = bus.imagePublicId;
  bus.imageUrl = '';
  bus.imagePublicId = '';
  await bus.save();
  await destroyImage(old);
  return buses.get(bus._id);
}

const baseRemoveBus = buses.remove;
buses.remove = async (id) => {
  const fresh = mongoose.isValidObjectId(id) ? await Bus.findById(id).select('+imagePublicId').lean() : null;
  const removed = await baseRemoveBus(id);
  if (fresh) await destroyImage(fresh.imagePublicId);
  return removed;
};

/** Fixed bus types & amenities, with how many buses use each. */
async function busMeta() {
  const { AMENITIES } = require('../utils/constants');
  const [types, amenities, total] = await Promise.all([
    Bus.aggregate([{ $group: { _id: '$type', n: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } }, seats: { $sum: '$totalSeats' } } }]),
    Bus.aggregate([{ $unwind: '$amenities' }, { $group: { _id: '$amenities', n: { $sum: 1 } } }]),
    Bus.countDocuments(),
  ]);
  const t = Object.fromEntries(types.map((r) => [r._id, r]));
  const a = countBy(amenities);
  return {
    totalBuses: total,
    types: BUS_TYPES.map((name) => ({ name, buses: t[name]?.n || 0, activeBuses: t[name]?.active || 0, seats: t[name]?.seats || 0 })),
    amenities: AMENITIES.map((name) => ({ name, buses: a[name] || 0 })),
  };
}

/* ---------------- Routes ---------------- */
function checkStops(route) {
  if (route.fromCity && route.toCity && route.fromCity.trim().toLowerCase() === route.toCity.trim().toLowerCase()) {
    throw ApiError.badRequest('From and To cities must be different.');
  }
  let last = -1;
  let lastFare = -1;
  const stops = route.stops || [];
  const names = new Set();
  stops.forEach((s, i) => {
    const key = s.name.trim().toLowerCase();
    if (names.has(key)) throw ApiError.badRequest(`Stop "${s.name}" is added twice.`);
    names.add(key);
    if (s.offsetMinutes < last) throw ApiError.badRequest(`Stop #${i + 1} (${s.name}): time is earlier than the bus leaves the stop before it.`);
    // The bus starts at the first stop and ends at the last: no halt there.
    if (i === 0 || i === stops.length - 1) s.haltMinutes = 0;
    if (s.offsetMinutes > route.durationMinutes) throw ApiError.badRequest(`Stop #${i + 1} (${s.name}) is after the journey ends.`);
    if ((s.fare || 0) < lastFare) throw ApiError.badRequest(`Stop #${i + 1} (${s.name}): fare is lower than the stop before it. Fare is counted from the first stop.`);
    last = s.offsetMinutes + (s.haltMinutes || 0);
    lastFare = s.fare || 0;
  });
  if (stops.length && (stops[0].offsetMinutes || 0) !== 0) throw ApiError.badRequest(`First stop (${stops[0].name}) must be at 0 h 0 min: the bus departs from there.`);
  if (stops.length && (stops[0].fare || 0) !== 0) throw ApiError.badRequest(`First stop (${stops[0].name}) fare must be ₹0: fares are counted from it.`);
}

/** Per-route schedule count, distinct buses and lowest active fare. */
async function decorateRoutes(items) {
  if (!items.length) return items;
  const rows = await Schedule.aggregate([
    { $match: { route: { $in: items.map((r) => r._id) } } },
    {
      $group: {
        _id: '$route',
        schedules: { $sum: 1 },
        activeSchedules: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        buses: { $addToSet: '$bus' },
        minFare: { $min: { $cond: [{ $eq: ['$status', 'active'] }, '$baseFare', null] } },
        firstDeparture: { $min: '$departureTime' },
      },
    },
  ]);
  const by = Object.fromEntries(rows.map((r) => [String(r._id), r]));
  return items.map((r) => {
    const x = by[String(r._id)];
    return { ...r, stats: { schedules: x?.schedules || 0, activeSchedules: x?.activeSchedules || 0, buses: x?.buses.length || 0, minFare: x?.minFare ?? null, firstDeparture: x?.firstDeparture || null } };
  });
}

/** Every distinct stop used across routes (the "stations" / boarding-dropping points view). */
async function listStops(q) {
  const term = typeof q.search === 'string' ? q.search.trim().slice(0, 60) : '';
  const rows = await Route.aggregate([
    { $unwind: '$stops' },
    {
      $group: {
        _id: { name: { $toLower: '$stops.name' }, city: { $toLower: '$stops.city' } },
        name: { $first: '$stops.name' },
        city: { $first: '$stops.city' },
        types: { $addToSet: '$stops.type' },
        routes: { $addToSet: { id: '$_id', code: '$code', status: '$status' } },
      },
    },
    { $sort: { city: 1, name: 1 } },
  ]);
  const re = term ? new RegExp(escapeRegex(term), 'i') : null;
  const items = rows
    .map((r) => {
      const t = new Set(r.types);
      const boarding = t.has('boarding') || t.has('both');
      const dropping = t.has('dropping') || t.has('both');
      return {
        name: r.name,
        city: r.city,
        kind: boarding && dropping ? 'both' : boarding ? 'boarding' : 'dropping',
        routes: r.routes,
        activeRoutes: r.routes.filter((x) => x.status === 'active').length,
      };
    })
    .filter((s) => !re || re.test(s.name) || re.test(s.city))
    .filter((s) => !q.kind || q.kind === 'all' || s.kind === q.kind || s.kind === 'both');
  return {
    items,
    summary: {
      total: items.length,
      boarding: items.filter((s) => s.kind !== 'dropping').length,
      dropping: items.filter((s) => s.kind !== 'boarding').length,
      cities: new Set(items.map((s) => (s.city || '').toLowerCase()).filter(Boolean)).size,
      routesWithStops: await Route.countDocuments({ 'stops.0': { $exists: true } }),
    },
  };
}

const routes = makeCrud({
  Model: Route,
  label: 'Route',
  searchFields: ['code', 'fromCity', 'toCity', 'stops.name'],
  sort: { fromCity: 1, toCity: 1 },
  filters: (q) => {
    const status = enumFilter(q.status, ROUTE_STATUS, 'Status');
    return status ? { status } : {};
  },
  duplicateMessage: 'A route with this code already exists.',
  decorate: decorateRoutes,
  summary: async () => ({
    ...(await statusSummary(Route, ROUTE_STATUS)),
    busesOnRoutes: (await Schedule.distinct('bus', { status: 'active' })).length,
  }),
  async beforeWrite(route, { isNew } = {}) {
    checkStops(route);
    if (isNew) return;
    // Seats are sold per leg (stop k → k+1). When stops are added, removed or re-ordered, the legs of
    // upcoming bookings move with them; this refuses the change if a booked stop is gone or seats would clash.
    const names = (r) => (r?.stops || []).map((x) => x.name.trim().toLowerCase()).join('|');
    const before = await Route.findById(route._id).select('stops').lean();
    if (names(before) === names(route)) return;
    await mongoose.connection.transaction((session) => remapRoute(route, session));
  },
  async beforeDelete(route) {
    if (await Schedule.exists({ route: route._id })) {
      throw ApiError.conflict('This route is used in schedules. Delete those schedules first, or mark the route inactive.');
    }
  },
});

/* ---------------- Schedules ---------------- */

/**
 * Same-bus warnings for one schedule `s` (saved or still in the form): other active
 * schedules of its bus that are on the road at the same time, and whether its own
 * trips overlap (route longer than the gap between its days). Never blocks a save.
 */
async function busWarnings(s, duration, others) {
  const clashes = others
    .filter((o) => String(o._id) !== String(s._id || '') && String(o.bus?._id || o.bus) === String(s.bus))
    .map((o) => ({ o, days: clashDays(s, duration, o, o.route?.durationMinutes) }))
    .filter((x) => x.days.length)
    .map(({ o, days }) => ({
      _id: o._id,
      route: o.route ? { code: o.route.code, fromCity: o.route.fromCity, toCity: o.route.toCity } : null,
      departureTime: o.departureTime,
      days,
    }));
  return { self: selfClash(s, duration), clashes };
}

const activeOfBuses = (busIds) =>
  Schedule.find({ bus: { $in: busIds }, status: 'active' })
    .select('bus route departureTime days validFrom validTo status')
    .populate({ path: 'route', select: 'code fromCity toCity durationMinutes' }).lean();

/** GET /admin/schedules/bus-check?bus=&route=&departureTime=&days=0,1&validFrom=&validTo=&exclude= */
async function busCheck(q) {
  if (!mongoose.isValidObjectId(q.bus) || !mongoose.isValidObjectId(q.route)) return { self: false, clashes: [] };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(q.departureTime || '')) return { self: false, clashes: [] };
  const days = String(q.days || '').split(',').map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  const route = await Route.findById(q.route).select('durationMinutes').lean();
  if (!route) return { self: false, clashes: [] };
  const s = { _id: mongoose.isValidObjectId(q.exclude) ? q.exclude : null, bus: q.bus, departureTime: q.departureTime, days, validFrom: q.validFrom || undefined, validTo: q.validTo || undefined };
  return busWarnings(s, route.durationMinutes, await activeOfBuses([q.bus]));
}

const schedules = makeCrud({
  Model: Schedule,
  label: 'Schedule',
  populate: [
    { path: 'route', select: 'code fromCity toCity durationMinutes status' },
    { path: 'bus', select: 'name regNo type totalSeats status' },
    { path: 'operator', select: 'name status' },
  ],
  sort: { departureTime: 1 },
  filters: async (q) => {
    const f = {};
    const status = enumFilter(q.status, SCHEDULE_STATUS, 'Status');
    if (status) f.status = status;
    ['route', 'bus', 'operator'].forEach((k) => { if (q[k]) f[k] = q[k]; });
    // Search matches route code/cities, bus name/reg no and operator name.
    const term = typeof q.search === 'string' ? q.search.trim() : '';
    if (term) {
      const [r, b, o] = await Promise.all([
        Route.find(searchFilter(term, ['code', 'fromCity', 'toCity'])).distinct('_id'),
        Bus.find({ $or: [...searchFilter(term, ['name']).$or, ...(searchFilter(term.replace(/[\s-]+/g, ''), ['regNo']).$or || [])] }).distinct('_id'),
        Operator.find(searchFilter(term, ['name'])).distinct('_id'),
      ]);
      f.$or = [{ route: { $in: r } }, { bus: { $in: b } }, { operator: { $in: o } }];
    }
    return f;
  },
  decorate: async (items) => {
    const others = await activeOfBuses([...new Set(items.map((sc) => String(sc.bus?._id || sc.bus)))]);
    return Promise.all(items.map(async (sc) => {
      const [h, m] = sc.departureTime.split(':').map(Number);
      const total = h * 60 + m + (sc.route?.durationMinutes || 0);
      const arrival = `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
      const busWarning = sc.status === 'active'
        ? await busWarnings({ ...sc, bus: sc.bus?._id || sc.bus }, sc.route?.durationMinutes, others)
        : { self: false, clashes: [] };
      return { ...sc, arrivalTime: arrival, arrivalDayOffset: Math.floor(total / 1440), busWarning };
    }));
  },
  summary: async () => {
    const base = await statusSummary(Schedule, SCHEDULE_STATUS);
    const rows = await Schedule.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: { $substrBytes: ['$departureTime', 0, 2] }, n: { $sum: 1 } } },
      { $sort: { n: -1, _id: 1 } },
    ]);
    const fare = await Schedule.aggregate([{ $match: { status: 'active' } }, { $group: { _id: null, avg: { $avg: '$baseFare' }, min: { $min: '$baseFare' }, max: { $max: '$baseFare' } } }]);
    const peak = rows[0];
    return {
      ...base,
      peakHour: peak ? { hour: Number(peak._id), schedules: peak.n, share: base.active ? Math.round((peak.n / base.active) * 100) : 0 } : null,
      fare: fare[0] ? { avg: Math.round(fare[0].avg), min: fare[0].min, max: fare[0].max } : null,
    };
  },
  async beforeWrite(s) {
    if (s.isModified('route')) {
      if (!(await Route.exists({ _id: s.route }))) throw ApiError.badRequest('Selected route does not exist.');
    }
    const bus = await Bus.findById(s.bus).lean();
    if (!bus) throw ApiError.badRequest('Selected bus does not exist.');
    if (s.isModified('bus')) s.operator = bus.operator;
    if (isMixedType(bus.type)) {
      if (!s.sleeperFare) throw ApiError.badRequest('This is a Seater + Sleeper bus: enter the sleeper fare too.');
    } else {
      s.sleeperFare = null;
    }
    if (s.validFrom && s.validTo && s.validFrom > s.validTo) throw ApiError.badRequest('Valid-from date must be before valid-to date.');
    s.days = [...new Set(s.days)].sort();
    if (!s.isNew && (s.isModified('bus') || s.isModified('route') || s.isModified('departureTime'))) {
      if (await Booking.exists({ schedule: s._id, status: 'confirmed', travelDate: { $gte: todayIST() } })) {
        throw ApiError.conflict('Bus, route or departure time cannot change while this schedule has upcoming bookings.');
      }
    }
  },
  async afterWrite(s, { isNew, adminId, before }) {
    if (!isNew && before.baseFare !== s.baseFare) await logBaseFare(s, before.baseFare, adminId);
  },
  async beforeDelete(s) {
    if (await Booking.exists({ schedule: s._id })) {
      throw ApiError.conflict('This schedule has bookings and cannot be deleted. Mark it inactive instead.');
    }
  },
});

module.exports = { operators, buses, routes, schedules, busCheck, setBusImage, removeBusImage, busMeta, listStops, TIMEZONE };
