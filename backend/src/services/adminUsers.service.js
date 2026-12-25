const mongoose = require('mongoose');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Session = require('../models/Session');
const ApiError = require('../utils/ApiError');
const { pagination, searchFilter, enumFilter, pageResult } = require('../utils/query');
const { ROLES, USER_STATUS } = require('../utils/constants');

const money = (n) => Math.round(n * 100) / 100;
const PUBLIC = 'firstName lastName email phone role status profileImage authProviders isEmailVerified isPhoneVerified address lastLogin createdAt';

/** Bookings belong to a user if made from their account, or (counter bookings) with their verified phone/email as contact. */
function bookingMatch(u) {
  const or = [{ user: u._id }];
  if (u.phone && u.isPhoneVerified) or.push({ 'contact.phone': u.phone });
  if (u.email && u.isEmailVerified) or.push({ 'contact.email': u.email });
  return { $or: or };
}

async function statsFor(users) {
  if (!users.length) return new Map();
  const byKey = new Map();
  users.forEach((u) => {
    byKey.set(`u:${u._id}`, String(u._id));
    if (u.phone && u.isPhoneVerified) byKey.set(`p:${u.phone}`, String(u._id));
    if (u.email && u.isEmailVerified) byKey.set(`e:${u.email}`, String(u._id));
  });
  const bookings = await Booking.find({ $or: users.map(bookingMatch).flatMap((m) => m.$or) })
    .select('user contact.phone contact.email status travelDate').lean();
  const stats = new Map(users.map((u) => [String(u._id), { bookings: 0, cancelled: 0, lastTravel: null, ids: [] }]));
  for (const b of bookings) {
    const owner = (b.user && byKey.get(`u:${b.user}`)) || byKey.get(`p:${b.contact?.phone}`) || byKey.get(`e:${b.contact?.email}`);
    const s = owner && stats.get(owner);
    if (!s) continue;
    s.bookings += 1;
    if (b.status === 'cancelled') s.cancelled += 1;
    if (!s.lastTravel || b.travelDate > s.lastTravel) s.lastTravel = b.travelDate;
    s.ids.push(b._id);
  }
  const allIds = [...stats.values()].flatMap((s) => s.ids);
  const pay = allIds.length
    ? await Payment.aggregate([
        { $match: { booking: { $in: allIds }, status: 'success' } },
        { $group: { _id: '$booking', net: { $sum: { $cond: [{ $eq: ['$kind', 'refund'] }, { $multiply: ['$amount', -1] }, '$amount'] } } } },
      ])
    : [];
  const netBy = new Map(pay.map((p) => [String(p._id), p.net]));
  for (const s of stats.values()) {
    s.spent = money(s.ids.reduce((a, id) => a + (netBy.get(String(id)) || 0), 0));
    delete s.ids;
  }
  return stats;
}

async function listUsers(q) {
  const page = pagination(q);
  const filter = searchFilter(q.search, ['firstName', 'lastName', 'email', 'phone']);
  const role = enumFilter(q.role, Object.values(ROLES), 'Role');
  const status = enumFilter(q.status, Object.values(USER_STATUS), 'Status');
  if (role) filter.role = role;
  if (status) filter.status = status;
  // Full name search ("Prince Raj") across first + last name.
  const term = typeof q.search === 'string' ? q.search.trim() : '';
  if (term.includes(' ')) {
    const [first, ...rest] = term.split(/\s+/);
    filter.$or.push({ $and: [searchFilter(first, ['firstName']).$or[0], searchFilter(rest.join(' '), ['lastName']).$or[0]] });
  }
  const monthStart = new Date(Date.now() - 30 * 86400 * 1000);
  const [items, total, counts] = await Promise.all([
    User.find(filter).select(PUBLIC).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit).lean(),
    User.countDocuments(filter),
    User.aggregate([{
      $group: {
        _id: null,
        total: { $sum: 1 },
        customers: { $sum: { $cond: [{ $eq: ['$role', ROLES.CUSTOMER] }, 1, 0] } },
        admins: { $sum: { $cond: [{ $eq: ['$role', ROLES.ADMIN] }, 1, 0] } },
        active: { $sum: { $cond: [{ $eq: ['$status', USER_STATUS.ACTIVE] }, 1, 0] } },
        blocked: { $sum: { $cond: [{ $eq: ['$status', USER_STATUS.BLOCKED] }, 1, 0] } },
        new30d: { $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, 1, 0] } },
      },
    }]),
  ]);
  const stats = await statsFor(items);
  items.forEach((u) => { u.stats = stats.get(String(u._id)); });
  const summary = counts[0] || { total: 0, customers: 0, admins: 0, active: 0, blocked: 0, new30d: 0 };
  delete summary._id;
  return { ...pageResult(items, total, page), summary };
}

async function getUser(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('User not found.');
  const user = await User.findById(id).select(PUBLIC).lean();
  if (!user) throw ApiError.notFound('User not found.');
  const [stats, recentBookings, sessions] = await Promise.all([
    statsFor([user]),
    Booking.find(bookingMatch(user)).sort({ createdAt: -1 }).limit(10)
      .select('bookingNo pnr trip.fromCity trip.toCity travelDate seats fare.total status paymentStatus departureAt boardAt createdAt').lean(),
    Session.countDocuments({ user: user._id, revokedAt: null, expiresAt: { $gt: new Date() } }),
  ]);
  user.stats = stats.get(String(user._id));
  user.stats.activeSessions = sessions;
  user.recentBookings = recentBookings;
  return user;
}

/** Block / unblock. Blocking also signs the user out everywhere. */
async function setStatus(id, status, admin) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('User not found.');
  if (String(id) === String(admin._id)) throw ApiError.badRequest('You cannot change your own account status.');
  const user = await User.findById(id);
  if (!user) throw ApiError.notFound('User not found.');
  if (status === USER_STATUS.BLOCKED && user.role === ROLES.ADMIN) {
    const otherActiveAdmins = await User.countDocuments({ role: ROLES.ADMIN, status: USER_STATUS.ACTIVE, _id: { $ne: user._id } });
    if (otherActiveAdmins === 0) throw ApiError.badRequest('At least one active admin must remain.');
  }
  user.status = status;
  await user.save();
  if (status === USER_STATUS.BLOCKED) await Session.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  return getUser(user._id);
}

module.exports = { listUsers, getUser, setStatus };
