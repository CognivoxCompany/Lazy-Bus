const mongoose = require('mongoose');
const FareRule = require('../models/FareRule');
const PriceLog = require('../models/PriceLog');
const Schedule = require('../models/Schedule');
const Route = require('../models/Route');
const Operator = require('../models/Operator');
const Seat = require('../models/Seat');
const ApiError = require('../utils/ApiError');
const { makeCrud } = require('./crud.service');
const { getSettingsDoc } = require('./settings.service');
const { pagination, searchFilter, enumFilter, pageResult } = require('../utils/query');
const { FARE_RULE_CATEGORIES, BUS_TYPES } = require('../utils/constants');
const { todayIST, weekdayOf } = require('../utils/time');
const { isMixedType, isBerthLabel } = require('../utils/seatLayout');
const { findByStops, describe, partFare } = require('../utils/segment');

const money = (n) => Math.round(n * 100) / 100;
const round10 = (n) => Math.max(10, Math.round(n / 10) * 10);

/* ------------------------------------------------------------------ */
/* Price engine                                                        */
/* ------------------------------------------------------------------ */

function applyAdjust(base, rule) {
  const v = rule.adjustType === 'percent' ? base * (1 + rule.adjustValue / 100) : base + rule.adjustValue;
  return Math.max(1, v);
}

function ruleMatches(rule, ctx) {
  if (rule.status !== 'active') return false;
  if (rule.route && String(rule.route._id || rule.route) !== String(ctx.routeId)) return false;
  if (rule.operator && String(rule.operator._id || rule.operator) !== String(ctx.operatorId)) return false;
  if (rule.busTypes?.length && !rule.busTypes.includes(ctx.busType)) return false;
  if (rule.days?.length && !rule.days.includes(ctx.weekday)) return false;
  if (rule.dateFrom && ctx.travelDate < rule.dateFrom) return false;
  if (rule.dateTo && ctx.travelDate > rule.dateTo) return false;
  return true;
}

/** Active rules that could apply on a date (one query, reuse for many trips). */
async function rulesForDate(travelDate) {
  return FareRule.find({
    status: 'active',
    $and: [
      { $or: [{ dateFrom: { $exists: false } }, { dateFrom: null }, { dateFrom: { $lte: travelDate } }] },
      { $or: [{ dateTo: { $exists: false } }, { dateTo: null }, { dateTo: { $gte: travelDate } }] },
    ],
  }).lean();
}

/**
 * Seat fare for one trip:
 *   base fare → the single highest-priority matching rule (tie: the bigger fare) → dynamic surge by occupancy
 *   → rounded to the nearest ₹10 when anything changed the base fare.
 */
function priceTrip({ baseFare, routeId, operatorId, busType, travelDate, booked = 0, totalSeats = 0 }, rules, dynamic) {
  const ctx = { routeId, operatorId, busType, travelDate, weekday: weekdayOf(travelDate) };
  let best = null;
  for (const r of rules) {
    if (!ruleMatches(r, ctx)) continue;
    const fare = applyAdjust(baseFare, r);
    if (!best || r.priority > best.rule.priority || (r.priority === best.rule.priority && fare > best.fare)) best = { rule: r, fare };
  }
  let fare = best ? best.fare : baseFare;
  const occupancy = totalSeats ? Math.round((booked / totalSeats) * 1000) / 10 : 0;
  let surgePercent = 0;
  if (dynamic?.enabled) {
    for (const t of [...(dynamic.tiers || [])].sort((a, b) => a.occupancy - b.occupancy)) {
      if (occupancy >= t.occupancy) surgePercent = t.percent;
    }
    fare *= 1 + surgePercent / 100;
  }
  const changed = Boolean(best) || surgePercent > 0;
  return {
    baseFare,
    seatFare: changed ? round10(fare) : baseFare,
    rule: best ? { _id: best.rule._id, name: best.rule.name, category: best.rule.category, adjustType: best.rule.adjustType, adjustValue: best.rule.adjustValue } : null,
    surgePercent,
    occupancy,
  };
}

/**
 * Seat (and, on Seater + Sleeper buses, berth) fare for a part of the route.
 * seg = segment.describe(...) result, or null for the whole route.
 * Returns priceTrip's result for seats plus sleeperFare / sleeperBaseFare (null when the bus has no berths) and the stops.
 */
function priceSegment({ schedule, routeId, operatorId, bus, travelDate, booked, seg }, rules, dynamic) {
  const share = seg ? seg.share : 1;
  const common = { routeId, operatorId, busType: bus.type, travelDate, booked, totalSeats: bus.seatNumbers.length };
  const seat = priceTrip({ ...common, baseFare: partFare(schedule.baseFare, share) }, rules, dynamic);
  const berth = isMixedType(bus.type) && schedule.sleeperFare
    ? priceTrip({ ...common, baseFare: partFare(schedule.sleeperFare, share) }, rules, dynamic)
    : null;
  return {
    ...seat,
    sleeperFare: berth ? berth.seatFare : null,
    sleeperBaseFare: berth ? berth.baseFare : null,
    boardingPoint: seg ? seg.boarding : '',
    droppingPoint: seg ? seg.dropping : '',
  };
}

/** Fare of one seat label for a priced trip (berths "U1".. on Seater + Sleeper buses use the sleeper fare). */
const fareOfSeat = (price, seatNo) => (price.sleeperFare && isBerthLabel(seatNo) ? price.sleeperFare : price.seatFare);

/**
 * Prices one schedule on a date, reading rules, surge settings and seats sold.
 * stops = { boarding, dropping } stop names for a part of the route (empty = whole route).
 */
async function priceSchedule(schedule, route, bus, operator, travelDate, settings, stops = {}) {
  const at = findByStops(route, stops.boarding, stops.dropping);
  const [rules, s, taken] = await Promise.all([
    rulesForDate(travelDate),
    settings ? Promise.resolve(settings) : getSettingsDoc(),
    require('./seatInventory.service').takenSeats(schedule._id, travelDate, at), // busy on this part of the route
  ]);
  const booked = taken.seats.length;
  const seg = describe(route, at);
  return priceSegment({ schedule, routeId: route._id, operatorId: operator._id, bus, travelDate, booked, seg }, rules, s.dynamicPricing);
}

/* ------------------------------------------------------------------ */
/* Logging                                                             */
/* ------------------------------------------------------------------ */

const fmtAdj = (r) => (r.adjustType === 'percent' ? `${r.adjustValue > 0 ? '+' : ''}${r.adjustValue}%` : `${r.adjustValue > 0 ? '+' : '−'}₹${Math.abs(r.adjustValue)}`);

async function scheduleLabel(scheduleId) {
  const s = await Schedule.findById(scheduleId).populate('route', 'code').populate('operator', 'name').lean();
  return s ? { label: `${s.route?.code} ${s.departureTime} • ${s.operator?.name}`, route: s.route?._id, operator: s.operator?._id } : { label: '' };
}

async function logBaseFare(schedule, oldValue, adminId, kind = 'base_fare', summary) {
  const l = await scheduleLabel(schedule._id);
  await PriceLog.create({
    kind, schedule: schedule._id, route: l.route, operator: l.operator, label: l.label,
    summary: summary || `Base fare ₹${oldValue} → ₹${schedule.baseFare}`, oldValue, newValue: schedule.baseFare, by: adminId,
  });
}

/* ------------------------------------------------------------------ */
/* Fare rules CRUD                                                     */
/* ------------------------------------------------------------------ */

const fareRules = makeCrud({
  Model: FareRule,
  label: 'Fare rule',
  searchFields: ['name', 'notes'],
  populate: [{ path: 'route', select: 'code fromCity toCity' }, { path: 'operator', select: 'name' }],
  sort: { status: 1, priority: -1, createdAt: -1 },
  filters: (q) => {
    const f = {};
    const status = enumFilter(q.status, ['active', 'inactive'], 'Status');
    const category = enumFilter(q.category, FARE_RULE_CATEGORIES, 'Category');
    if (status) f.status = status;
    if (category) f.category = category;
    if (q.route) f.route = q.route;
    return f;
  },
  decorate: async (items) => {
    const today = todayIST();
    return items.map((r) => ({ ...r, state: r.status !== 'active' ? 'inactive' : r.dateTo && r.dateTo < today ? 'expired' : r.dateFrom && r.dateFrom > today ? 'upcoming' : 'live' }));
  },
  async summary() {
    const today = todayIST();
    const rules = await FareRule.find().select('status dateFrom dateTo category').lean();
    const live = rules.filter((r) => r.status === 'active' && !(r.dateTo && r.dateTo < today) && !(r.dateFrom && r.dateFrom > today));
    return {
      total: rules.length,
      live: live.length,
      upcoming: rules.filter((r) => r.status === 'active' && r.dateFrom && r.dateFrom > today).length,
      expired: rules.filter((r) => r.status === 'active' && r.dateTo && r.dateTo < today).length,
      inactive: rules.filter((r) => r.status !== 'active').length,
    };
  },
  async beforeWrite(rule) {
    if (rule.dateFrom && rule.dateTo && rule.dateFrom > rule.dateTo) throw ApiError.badRequest('"From" date must be on or before the "To" date.');
    if (rule.adjustType === 'percent' && (rule.adjustValue < -90 || rule.adjustValue > 300)) throw ApiError.badRequest('Percent change must be between −90% and +300%.');
    if (rule.adjustType === 'flat' && Math.abs(rule.adjustValue) > 10000) throw ApiError.badRequest('Flat change must be within ±₹10,000.');
    if (rule.adjustValue === 0) throw ApiError.badRequest('Change cannot be 0.');
    if (rule.isModified('route') && rule.route && !(await Route.exists({ _id: rule.route }))) throw ApiError.badRequest('Selected route does not exist.');
    if (rule.isModified('operator') && rule.operator && !(await Operator.exists({ _id: rule.operator }))) throw ApiError.badRequest('Selected operator does not exist.');
    if (rule.days) rule.days = [...new Set(rule.days)].sort();
  },
  async afterWrite(rule, { isNew, adminId, before }) {
    let summary;
    if (isNew) summary = `New rule ${fmtAdj(rule)} (priority ${rule.priority})`;
    else {
      const changes = [];
      if (before.adjustType !== rule.adjustType || before.adjustValue !== rule.adjustValue) changes.push(`${fmtAdj(before)} → ${fmtAdj(rule)}`);
      if (before.status !== rule.status) changes.push(`${before.status} → ${rule.status}`);
      if (before.priority !== rule.priority) changes.push(`priority ${before.priority} → ${rule.priority}`);
      if (before.dateFrom !== rule.dateFrom || before.dateTo !== rule.dateTo) changes.push(`dates ${rule.dateFrom || '…'} to ${rule.dateTo || '…'}`);
      summary = changes.join(', ') || 'Conditions updated';
    }
    await PriceLog.create({ kind: isNew ? 'rule_created' : 'rule_updated', rule: rule._id, route: rule.route, operator: rule.operator, label: rule.name, summary, by: adminId });
  },
  async afterDelete(rule, { adminId }) {
    await PriceLog.create({ kind: 'rule_deleted', route: rule.route, operator: rule.operator, label: rule.name, summary: `Rule deleted (${fmtAdj(rule)})`, by: adminId });
  },
});

/* ------------------------------------------------------------------ */
/* Preview, bulk change, history, dynamic settings                     */
/* ------------------------------------------------------------------ */

/** Every schedule with its price on a date: base fare, rule applied, current surge and final seat fare. */
async function preview(q) {
  const date = q.date || todayIST();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw ApiError.badRequest('date must be YYYY-MM-DD.');
  const page = pagination(q);
  const filter = {};
  if (q.status !== 'all') filter.status = 'active';
  for (const k of ['route', 'operator']) {
    if (q[k]) {
      if (!mongoose.isValidObjectId(q[k])) throw ApiError.badRequest(`${k} filter is invalid.`);
      filter[k] = q[k];
    }
  }
  if (typeof q.search === 'string' && q.search.trim()) {
    const [r, o] = await Promise.all([
      Route.find(searchFilter(q.search, ['code', 'fromCity', 'toCity'])).distinct('_id'),
      Operator.find(searchFilter(q.search, ['name'])).distinct('_id'),
    ]);
    filter.$or = [{ route: { $in: r } }, { operator: { $in: o } }];
  }
  const [schedules, total, rules, settings] = await Promise.all([
    Schedule.find(filter).sort({ departureTime: 1 }).skip(page.skip).limit(page.limit)
      .populate('route', 'code fromCity toCity').populate('bus', 'name regNo type seatNumbers').populate('operator', 'name').lean(),
    Schedule.countDocuments(filter),
    rulesForDate(date),
    getSettingsDoc(),
  ]);
  const booked = await Seat.aggregate([
    { $match: { schedule: { $in: schedules.map((s) => s._id) }, travelDate: date } },
    { $group: { _id: { s: '$schedule', n: '$seatNo' } } }, // seats are stored per leg: count each seat once
    { $group: { _id: '$_id.s', n: { $sum: 1 } } },
  ]);
  const bookedBy = new Map(booked.map((b) => [String(b._id), b.n]));
  const weekday = weekdayOf(date);
  const items = schedules.map((s) => {
    const p = priceTrip({
      baseFare: s.baseFare, routeId: s.route._id, operatorId: s.operator._id, busType: s.bus.type, travelDate: date,
      booked: bookedBy.get(String(s._id)) || 0, totalSeats: s.bus.seatNumbers.length,
    }, rules, settings.dynamicPricing);
    const { seatNumbers, ...bus } = s.bus;
    return {
      scheduleId: s._id, status: s.status, departureTime: s.departureTime, runs: s.days.includes(weekday),
      route: s.route, bus: { ...bus, totalSeats: seatNumbers.length }, operator: s.operator,
      booked: bookedBy.get(String(s._id)) || 0, ...p,
    };
  });
  return { ...pageResult(items, total, page), date, dynamicPricing: settings.dynamicPricing };
}

/** Change base fares of many schedules by a percentage (rounded to ₹10). */
async function bulkAdjust({ route, operator, percent, dryRun }, adminId) {
  const filter = {};
  if (route) filter.route = route;
  if (operator) filter.operator = operator;
  const schedules = await Schedule.find(filter).populate('route', 'code').populate('operator', 'name');
  if (!schedules.length) throw ApiError.badRequest('No schedules match this selection.');
  const changes = schedules.map((s) => ({ s, oldValue: s.baseFare, newValue: round10(s.baseFare * (1 + percent / 100)) })).filter((c) => c.newValue !== c.oldValue);
  const preview = changes.slice(0, 50).map((c) => ({ scheduleId: c.s._id, label: `${c.s.route?.code} ${c.s.departureTime} • ${c.s.operator?.name}`, oldValue: c.oldValue, newValue: c.newValue }));
  if (dryRun) return { matched: schedules.length, changed: changes.length, preview };
  if (changes.length) {
    await Schedule.bulkWrite(changes.map((c) => ({ updateOne: { filter: { _id: c.s._id }, update: { $set: { baseFare: c.newValue } } } })));
    await PriceLog.insertMany(changes.map((c) => ({
      kind: 'bulk', schedule: c.s._id, route: c.s.route?._id, operator: c.s.operator?._id,
      label: `${c.s.route?.code} ${c.s.departureTime} • ${c.s.operator?.name}`,
      summary: `Bulk ${percent > 0 ? '+' : ''}${percent}%: ₹${c.oldValue} → ₹${c.newValue}`, oldValue: c.oldValue, newValue: c.newValue, by: adminId,
    })));
  }
  return { matched: schedules.length, changed: changes.length, preview };
}

async function history(q) {
  const page = pagination(q);
  const filter = {};
  const kind = enumFilter(q.kind, ['base_fare', 'bulk', 'rule_created', 'rule_updated', 'rule_deleted', 'dynamic'], 'Kind');
  if (kind) filter.kind = kind;
  if (typeof q.search === 'string' && q.search.trim()) Object.assign(filter, searchFilter(q.search, ['label', 'summary']));
  const [items, total] = await Promise.all([
    PriceLog.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit)
      .populate('route', 'code fromCity toCity').populate('operator', 'name').populate('by', 'firstName lastName').lean(),
    PriceLog.countDocuments(filter),
  ]);
  return pageResult(items, total, page);
}

async function getDynamic() {
  const s = await getSettingsDoc();
  return s.dynamicPricing;
}

async function setDynamic({ enabled, tiers }, adminId) {
  const s = await getSettingsDoc();
  const before = JSON.stringify(s.dynamicPricing);
  if (enabled !== undefined) s.dynamicPricing.enabled = enabled;
  if (tiers !== undefined) s.dynamicPricing.tiers = [...tiers].sort((a, b) => a.occupancy - b.occupancy);
  s.updatedBy = adminId;
  await s.save();
  const d = s.dynamicPricing;
  if (JSON.stringify(d) !== before) {
    await PriceLog.create({
      kind: 'dynamic', label: 'Dynamic surge',
      summary: `${d.enabled ? 'ON' : 'OFF'}: ${d.tiers.map((t) => `${t.occupancy}% full → +${t.percent}%`).join(', ') || 'no tiers'}`, by: adminId,
    });
  }
  return d;
}

module.exports = { priceTrip, priceSegment, fareOfSeat, priceSchedule, rulesForDate, fareRules, preview, bulkAdjust, history, getDynamic, setDynamic, logBaseFare, round10, BUS_TYPES };
