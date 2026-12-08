const mongoose = require('mongoose');
const Staff = require('../models/Staff');
const Operator = require('../models/Operator');
const Bus = require('../models/Bus');
const Schedule = require('../models/Schedule');
const ApiError = require('../utils/ApiError');
const { makeCrud } = require('./crud.service');
const { enumFilter } = require('../utils/query');
const { STAFF_STATUS } = require('../utils/constants');
const { todayIST, addDays } = require('../utils/time');

const EXPIRY_WARN_DAYS = 30;

function licenseState(expiry, today = todayIST()) {
  if (!expiry) return null;
  if (expiry < today) return 'expired';
  if (expiry <= addDays(today, EXPIRY_WARN_DAYS)) return 'expiring';
  return 'valid';
}

/** Adds the assigned bus's weekly departures (active schedules) and licence state. */
async function decorate(items) {
  const busIds = [...new Set(items.filter((s) => s.bus).map((s) => String(s.bus._id || s.bus)))];
  const rows = busIds.length
    ? await Schedule.aggregate([
        { $match: { bus: { $in: busIds.map((id) => new mongoose.Types.ObjectId(id)) }, status: 'active' } },
        { $group: { _id: '$bus', perWeek: { $sum: { $size: '$days' } }, schedules: { $sum: 1 } } },
      ])
    : [];
  const by = new Map(rows.map((r) => [String(r._id), r]));
  const today = todayIST();
  return items.map((s) => {
    const r = s.bus ? by.get(String(s.bus._id || s.bus)) : null;
    return {
      ...s,
      stats: { schedules: r?.schedules || 0, departuresPerWeek: r?.perWeek || 0 },
      ...(s.kind === 'driver' && { licenseState: licenseState(s.licenseExpiry, today) }),
    };
  });
}

function makeStaffCrud(kind) {
  const label = kind === 'driver' ? 'Driver' : 'Conductor';
  return makeCrud({
    Model: Staff,
    label,
    searchFields: ['name', 'phone', 'email', kind === 'driver' ? 'licenseNo' : 'badgeNo'],
    populate: [
      { path: 'operator', select: 'name status' },
      { path: 'bus', select: 'name regNo type status operator' },
    ],
    sort: { name: 1 },
    filters: (q) => {
      const f = { kind };
      const status = enumFilter(q.status, STAFF_STATUS, 'Status');
      if (status) f.status = status;
      for (const k of ['operator', 'bus']) {
        if (q[k]) {
          if (!mongoose.isValidObjectId(q[k])) throw ApiError.badRequest(`${k} filter is invalid.`);
          f[k] = q[k];
        }
      }
      const assigned = enumFilter(q.assigned, ['yes', 'no'], 'Assigned');
      if (assigned) f.bus = assigned === 'yes' ? { $ne: null } : null;
      if (kind === 'driver') {
        const lic = enumFilter(q.license, ['expiring', 'expired'], 'License');
        const today = todayIST();
        if (lic === 'expired') f.licenseExpiry = { $lt: today };
        if (lic === 'expiring') f.licenseExpiry = { $gte: today, $lte: addDays(today, EXPIRY_WARN_DAYS) };
      }
      return f;
    },
    duplicateMessage: kind === 'driver'
      ? 'A driver with this phone number or licence number already exists.'
      : 'A conductor with this phone number or badge number already exists.',
    decorate,
    async summary() {
      const today = todayIST();
      const [row] = await Staff.aggregate([
        { $match: { kind } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
            on_leave: { $sum: { $cond: [{ $eq: ['$status', 'on_leave'] }, 1, 0] } },
            inactive: { $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] } },
            unassigned: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'active'] }, { $eq: ['$bus', null] }] }, 1, 0] } },
            licenseExpired: { $sum: { $cond: [{ $and: [{ $ne: [{ $ifNull: ['$licenseExpiry', null] }, null] }, { $lt: ['$licenseExpiry', today] }] }, 1, 0] } },
            licenseExpiring: { $sum: { $cond: [{ $and: [{ $gte: ['$licenseExpiry', today] }, { $lte: ['$licenseExpiry', addDays(today, EXPIRY_WARN_DAYS)] }] }, 1, 0] } },
          },
        },
      ]);
      const out = row || { total: 0, active: 0, on_leave: 0, inactive: 0, unassigned: 0, licenseExpired: 0, licenseExpiring: 0 };
      delete out._id;
      if (kind !== 'driver') { delete out.licenseExpired; delete out.licenseExpiring; }
      return out;
    },
    async beforeWrite(doc) {
      if (doc.isNew) doc.kind = kind;
      if (kind === 'driver' && (!doc.licenseNo || !doc.licenseExpiry)) {
        throw ApiError.badRequest('Driving licence number and expiry date are required.');
      }
      if (doc.isModified('operator')) {
        const op = await Operator.findById(doc.operator).lean();
        if (!op) throw ApiError.badRequest('Selected operator does not exist.');
        if (op.status === 'suspended') throw ApiError.badRequest('Cannot add staff to a suspended operator.');
        // Moving to another operator drops a bus that belongs to the old one.
        if (!doc.isModified('bus') && doc.bus) {
          const b = await Bus.findById(doc.bus).select('operator').lean();
          if (!b || String(b.operator) !== String(doc.operator)) doc.bus = null;
        }
      }
      if (doc.status === 'inactive') doc.bus = null;
      if (doc.bus && (doc.isModified('bus') || doc.isModified('status'))) {
        const b = await Bus.findById(doc.bus).select('operator status regNo').lean();
        if (!b) throw ApiError.badRequest('Selected bus does not exist.');
        if (String(b.operator) !== String(doc.operator)) throw ApiError.badRequest(`Bus ${b.regNo} belongs to another operator.`);
        if (b.status === 'inactive') throw ApiError.badRequest(`Bus ${b.regNo} is inactive.`);
      }
    },
  });
}

module.exports = { drivers: makeStaffCrud('driver'), conductors: makeStaffCrud('conductor'), licenseState };
