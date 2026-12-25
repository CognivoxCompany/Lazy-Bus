const mongoose = require('mongoose');
const Session = require('../models/Session');
const SavedPassenger = require('../models/SavedPassenger');
const SavedAddress = require('../models/SavedAddress');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { USER_STATUS } = require('../utils/constants');
const { destroyImage } = require('./media.service');
const { todayIST } = require('../utils/time');
const userService = require('./user.service');
const { normalizePhone } = require('./auth.service');
const { stats } = require('./myBookings.service');
const { customerUnreadCount } = require('./notification.service');
const PushToken = require('../models/PushToken');
const push = require('./push.service');

/* Customer app: Profile, Personal Information, App Preferences, Login Activity, Saved Passengers / Addresses. */

/** GET /customer/profile/summary: the Profile screen header and stat tiles in one call. */
async function summary(user) {
  const [bookings, passengers, addresses, unreadNotifications] = await Promise.all([
    stats(user._id),
    SavedPassenger.countDocuments({ user: user._id }),
    SavedAddress.countDocuments({ user: user._id }),
    customerUnreadCount(user),
  ]);
  return {
    user: user.toPublicJSON(),
    preferences: preferencesOf(user),
    bookings, savedPassengers: passengers, savedAddresses: addresses, unreadNotifications,
    memberSince: user.createdAt,
  };
}

/** PATCH /customer/profile: name, mobile for bookings (not verified), gender, date of birth. */
async function updateProfile(user, input) {
  if (input.firstName !== undefined) user.firstName = input.firstName.trim();
  if (input.lastName !== undefined) user.lastName = input.lastName.trim();
  if (input.contactPhone !== undefined) user.contactPhone = input.contactPhone.trim() ? normalizePhone(input.contactPhone) : '';
  if (input.gender !== undefined) user.gender = input.gender;
  if (input.dateOfBirth !== undefined) {
    const d = input.dateOfBirth;
    if (d && (d > todayIST() || d < '1900-01-01')) throw ApiError.badRequest('Enter a real date of birth.');
    user.dateOfBirth = d;
  }
  return userService.saveUser(user);
}

/* ---------------------------- Preferences ---------------------------- */

function preferencesOf(user) {
  const p = user.preferences || {};
  return {
    language: p.language || 'en', theme: p.theme || 'light', fontSize: p.fontSize || 'medium',
    notifications: { push: p.notifications?.push ?? true, email: p.notifications?.email ?? true, sms: p.notifications?.sms ?? true },
  };
}

async function updatePreferences(user, input) {
  ['language', 'theme', 'fontSize'].forEach((k) => { if (input[k] !== undefined) user.set(`preferences.${k}`, input[k]); });
  if (input.notifications) {
    ['push', 'email', 'sms'].forEach((k) => {
      if (input.notifications[k] !== undefined) user.set(`preferences.notifications.${k}`, input.notifications[k]);
    });
  }
  await userService.saveUser(user);
  return preferencesOf(user);
}

/* --------------------------- Login activity --------------------------- */

/** "Chrome on Windows", "LazyBus app on Android"… from the User-Agent header. */
function deviceOf(ua = '') {
  const os = /android/i.test(ua) ? 'Android' : /iphone|ipad|ios/i.test(ua) ? 'iPhone' : /windows/i.test(ua) ? 'Windows'
    : /mac os|macintosh/i.test(ua) ? 'Mac' : /linux/i.test(ua) ? 'Linux' : '';
  const client = /^Dart\//i.test(ua) || /okhttp/i.test(ua) ? 'LazyBus app' : /edg\//i.test(ua) ? 'Edge' : /opr\//i.test(ua) ? 'Opera'
    : /chrome\//i.test(ua) ? 'Chrome' : /firefox\//i.test(ua) ? 'Firefox' : /safari\//i.test(ua) ? 'Safari' : 'Unknown device';
  return os ? `${client} on ${os}` : client;
}

/** GET /customer/sessions: the last 20 logins, newest first; `current` marks this device. */
async function listSessions(user, currentSessionId) {
  const now = new Date();
  const rows = await Session.find({ user: user._id }).sort({ createdAt: -1 }).limit(20).lean();
  return rows.map((s) => ({
    _id: s._id,
    device: deviceOf(s.userAgent),
    provider: s.provider,
    ip: s.ip || null,
    loggedInAt: s.createdAt,
    status: s.revokedAt ? 'logged_out' : s.expiresAt <= now ? 'expired' : 'active',
    endedAt: s.revokedAt || (s.expiresAt <= now ? s.expiresAt : null),
    current: String(s._id) === String(currentSessionId),
  }));
}

async function revokeSession(user, id, currentSessionId) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Session not found.');
  if (String(id) === String(currentSessionId)) throw ApiError.badRequest('This is the device you are using. Use Logout instead.');
  const r = await Session.updateOne({ _id: id, user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  if (!r.matchedCount && !(await Session.exists({ _id: id, user: user._id }))) throw ApiError.notFound('Session not found.');
  await push.forgetSessions([id]);
  return { revoked: r.modifiedCount };
}

/** "Log out of all other devices". */
async function revokeOtherSessions(user, currentSessionId) {
  const others = await Session.find({ user: user._id, _id: { $ne: currentSessionId }, revokedAt: null }).distinct('_id');
  await push.forgetSessions(others);
  const r = await Session.updateMany(
    { user: user._id, _id: { $ne: currentSessionId }, revokedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { revokedAt: new Date() } }
  );
  return { revoked: r.modifiedCount };
}

/* ----------------------- Saved passengers / addresses ----------------------- */

/**
 * List/create/update/delete for records owned by one customer. `flag` is the one-per-customer marker
 * (isSelf / isDefault): setting it on one record clears it on the others.
 */
function ownedList({ Model, label, fields, flag, sort, firstGetsFlag = false }) {
  const pick = (input) => Object.fromEntries(fields.filter((f) => input[f] !== undefined).map((f) => [f, typeof input[f] === 'string' ? input[f].trim() : input[f]]));
  const own = async (user, id) => {
    const doc = mongoose.isValidObjectId(id) ? await Model.findOne({ _id: id, user: user._id }) : null;
    if (!doc) throw ApiError.notFound(`${label} not found.`);
    return doc;
  };
  const clearFlag = (user, exceptId) => Model.updateMany({ user: user._id, _id: { $ne: exceptId }, [flag]: true }, { $set: { [flag]: false } });
  const list = (user) => Model.find({ user: user._id }).sort(sort).lean();
  return {
    list,
    async create(user, input) {
      const n = await Model.countDocuments({ user: user._id });
      if (n >= Model.LIMIT) throw ApiError.badRequest(`You can save up to ${Model.LIMIT} ${label.toLowerCase()}s. Delete one to add another.`);
      const data = pick(input);
      if (firstGetsFlag && n === 0) data[flag] = true;
      const doc = await Model.create({ ...data, user: user._id });
      if (doc[flag]) await clearFlag(user, doc._id);
      return doc.toObject();
    },
    async update(user, id, input) {
      const doc = await own(user, id);
      const data = pick(input);
      if (firstGetsFlag && data[flag] === false && doc[flag]) throw ApiError.badRequest(`Make another ${label.toLowerCase()} the default instead.`);
      doc.set(data);
      await doc.save();
      if (doc[flag]) await clearFlag(user, doc._id);
      return doc.toObject();
    },
    async remove(user, id) {
      const doc = await own(user, id);
      await doc.deleteOne();
      if (firstGetsFlag && doc[flag]) {
        const next = await Model.findOne({ user: user._id }).sort({ createdAt: 1 });
        if (next) { next[flag] = true; await next.save(); }
      }
    },
  };
}

const passengers = ownedList({
  Model: SavedPassenger, label: 'Passenger', fields: ['name', 'age', 'gender', 'isSelf'], flag: 'isSelf',
  sort: { isSelf: -1, createdAt: 1 },
});

const addresses = ownedList({
  Model: SavedAddress, label: 'Address', fields: ['label', 'name', 'line1', 'landmark', 'city', 'state', 'pincode', 'isDefault'],
  flag: 'isDefault', sort: { isDefault: -1, createdAt: 1 }, firstGetsFlag: true,
});

/**
 * POST /customer/account/delete { confirm: "DELETE" } — the customer closes their account (Play Store requirement).
 * Personal data is removed; bookings and payments stay (needed for tax/refund records) but are no longer
 * linked to a name, email or phone on the account. Blocked while a confirmed trip is still ahead.
 */
async function deleteAccount(user) {
  const upcoming = await Booking.countDocuments({ user: user._id, status: 'confirmed', ...require('../utils/departure').aheadFilter() });
  if (upcoming) {
    throw ApiError.conflict(`You have ${upcoming} upcoming trip${upcoming > 1 ? 's' : ''}. Cancel ${upcoming > 1 ? 'them' : 'it'} from My Bookings first, then delete your account.`);
  }
  const fresh = await User.findById(user._id).select('+profileImagePublicId');
  if (!fresh) throw ApiError.notFound('Account not found.');
  const photo = fresh.profileImagePublicId;
  await User.updateOne({ _id: fresh._id }, {
    $set: {
      status: USER_STATUS.DELETED, firstName: 'Deleted', lastName: 'User', contactPhone: '', profileImage: '',
      profileImagePublicId: '', gender: '', dateOfBirth: '', isEmailVerified: false, isPhoneVerified: false, authProviders: [],
    },
    $unset: { email: 1, phone: 1, firebaseUid: 1, referralCode: 1, address: 1 },
  });
  await Promise.all([
    Session.updateMany({ user: fresh._id, revokedAt: null }, { $set: { revokedAt: new Date() } }),
    SavedPassenger.deleteMany({ user: fresh._id }),
    SavedAddress.deleteMany({ user: fresh._id }),
    Notification.deleteMany({ user: fresh._id }),
    PushToken.deleteMany({ user: fresh._id }),
  ]);
  await destroyImage(photo);
  return { deleted: true };
}

module.exports = {
  deleteAccount,
  summary, updateProfile, preferencesOf, updatePreferences,
  listSessions, revokeSession, revokeOtherSessions, deviceOf, passengers, addresses,
};
