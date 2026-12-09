const mongoose = require('mongoose');
const Referral = require('../models/Referral');
const ReferralCode = require('../models/ReferralCode');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { makeCrud } = require('./crud.service');
const { pagination, enumFilter, pageResult, escapeRegex } = require('../utils/query');
const { todayIST } = require('../utils/time');
const { getSettingsDoc } = require('./settings.service');
const { program } = require('./referral.service');

/* Admin → Refer & Earn: programme settings, admin-made codes, and every referral. */

function checkRule(rule, label) {
  if (!rule) return;
  if (rule.type === 'percent' && rule.value > 100) throw ApiError.badRequest(`${label}: percent cannot be more than 100%.`);
  if (rule.type === 'flat') rule.maxAmount = 0;
}

async function getProgram() {
  return program();
}

async function setProgram(body, adminId) {
  const s = await getSettingsDoc();
  const cur = s.referral?.toObject ? s.referral.toObject() : (s.referral || {});
  const next = { ...cur, ...body };
  ['referrerReward', 'friendReward'].forEach((k) => {
    if (body[k]) next[k] = { ...(cur[k] || {}), ...body[k] };
  });
  checkRule(next.referrerReward, 'Referrer reward');
  checkRule(next.friendReward, 'Friend reward');
  s.referral = next;
  s.updatedBy = adminId;
  await s.save();
  return program();
}

function codeState(c, today = todayIST()) {
  if (c.status !== 'active') return 'inactive';
  if (c.validFrom && c.validFrom > today) return 'scheduled';
  if (c.validTo && c.validTo < today) return 'expired';
  if (c.usageLimit && c.usedCount >= c.usageLimit) return 'used_up';
  return 'live';
}

const codes = makeCrud({
  Model: ReferralCode,
  label: 'Referral code',
  searchFields: ['code', 'name', 'description'],
  sort: { status: 1, createdAt: -1 },
  duplicateMessage: 'A referral code with this name already exists.',
  filters: (q) => {
    const status = enumFilter(q.status, ['active', 'inactive'], 'Status');
    return status ? { status } : {};
  },
  decorate: async (items) => {
    const today = todayIST();
    const stats = await Referral.aggregate([
      { $match: { adminCode: { $in: items.map((c) => c._id) } } },
      {
        $group: {
          _id: '$adminCode',
          joined: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, 1, 0] } },
          rewarded: { $sum: { $cond: [{ $eq: ['$status', 'rewarded'] }, 1, 0] } },
          given: { $sum: { $cond: [{ $eq: ['$status', 'rewarded'] }, '$refereeReward', 0] } },
        },
      },
    ]);
    const by = new Map(stats.map((s) => [String(s._id), s]));
    return items.map((c) => {
      const s = by.get(String(c._id));
      return { ...c, state: codeState(c, today), stats: { joined: s?.joined || 0, rewarded: s?.rewarded || 0, given: s?.given || 0 } };
    });
  },
  async beforeWrite(c) {
    if (c.validFrom && c.validTo && c.validFrom > c.validTo) throw ApiError.badRequest('"Valid from" must be on or before "Valid to".');
    checkRule(c.friendReward, 'Reward');
    if (c.isModified('code') && await User.exists({ referralCode: c.code })) {
      throw ApiError.conflict('A customer already has this referral code. Choose another code.');
    }
  },
  async beforeDelete(c) {
    if (await Referral.exists({ adminCode: c._id })) {
      throw ApiError.badRequest('This code has been used, so it cannot be deleted. Make it inactive instead.');
    }
  },
});

const PERSON = 'firstName lastName email phone referralCode';

/** GET /admin/referrals?status=&source=&search=&page= — every referral, newest first. */
async function listReferrals(q) {
  const page = pagination(q);
  const f = {};
  const status = enumFilter(q.status, ['pending', 'rewarded', 'cancelled'], 'Status');
  const source = enumFilter(q.source, ['customer', 'admin'], 'Source');
  if (status) f.status = status;
  if (source) f.source = source;
  if (q.code && mongoose.isValidObjectId(q.code)) f.adminCode = q.code;
  if (q.search && String(q.search).trim()) {
    const re = new RegExp(escapeRegex(String(q.search).trim()), 'i');
    const people = await User.find({ $or: [{ firstName: re }, { lastName: re }, { email: re }, { phone: re }] }).select('_id').limit(200).lean();
    const ids = people.map((p) => p._id);
    f.$or = [{ code: re }, { referrer: { $in: ids } }, { referee: { $in: ids } }];
  }
  const [items, total] = await Promise.all([
    Referral.find(f).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit)
      .populate('referrer', PERSON).populate('referee', PERSON).populate('adminCode', 'code name').populate('booking', 'bookingNo pnr fare.total')
      .lean(),
    Referral.countDocuments(f),
  ]);
  return pageResult(items, total, page);
}

/** Totals for the page header. */
async function stats() {
  const [byStatus, money, activeCodes, customersWithCode] = await Promise.all([
    Referral.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Referral.aggregate([
      { $match: { status: 'rewarded' } },
      { $group: { _id: null, referrer: { $sum: { $ifNull: ['$referrerReward', '$rewardAmount'] } }, friend: { $sum: { $ifNull: ['$refereeReward', '$rewardAmount'] } } } },
    ]),
    ReferralCode.countDocuments({ status: 'active' }),
    User.countDocuments({ role: 'customer', referralCode: { $exists: true } }),
  ]);
  const n = Object.fromEntries(byStatus.map((s) => [s._id, s.n]));
  const m = money[0] || { referrer: 0, friend: 0 };
  return {
    total: (n.pending || 0) + (n.rewarded || 0) + (n.cancelled || 0),
    pending: n.pending || 0,
    rewarded: n.rewarded || 0,
    cancelled: n.cancelled || 0,
    rewardsGiven: m.referrer + m.friend,
    activeCodes,
    customersWithCode,
  };
}

/** POST /admin/referrals/:id/cancel { reason } — stop a pending referral (e.g. fake accounts). */
async function cancelReferral(id, { reason }) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Referral not found.');
  const r = await Referral.findById(id);
  if (!r) throw ApiError.notFound('Referral not found.');
  if (r.status !== 'pending') throw ApiError.badRequest('Only a pending referral can be cancelled.');
  r.status = 'cancelled';
  r.cancelledAt = new Date();
  r.cancelReason = reason;
  await r.save();
  if (r.adminCode) await ReferralCode.updateOne({ _id: r.adminCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
  return r;
}

module.exports = { getProgram, setProgram, codes, listReferrals, stats, cancelReferral };
