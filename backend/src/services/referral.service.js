const crypto = require('crypto');
const Referral = require('../models/Referral');
const ReferralCode = require('../models/ReferralCode');
const User = require('../models/User');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { todayIST } = require('../utils/time');
const { getSettingsDoc } = require('./settings.service');
const { notifyCustomer } = require('./notification.service');

/*
 * Refer & Earn. Each customer gets a code; a new customer enters a friend's code once (within the join window of
 * signing up, before their first completed trip). Admins can also make codes (partners, campaigns): with those only
 * the new customer gets a reward. When the friend's first completed trip meets the minimum fare, rewards are given.
 * Admin → Refer & Earn sets the rewards (flat ₹ or % of that trip, with a cap), limits, and can switch it all off.
 * Rewards are kept as earnings; spending them comes with the wallet.
 */

const REWARD = 100; // default flat reward (kept for older callers)
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const shortName = (u) => [u?.firstName, u?.lastName ? `${u.lastName[0]}.` : ''].filter(Boolean).join(' ') || 'A friend';
const plainRule = (r) => (r ? { type: r.type, value: r.value, maxAmount: r.maxAmount || 0 } : null);

/** Admin settings for the programme (with defaults). */
async function program() {
  const s = await getSettingsDoc();
  const p = s.referral || {};
  return {
    enabled: p.enabled !== false,
    referrerReward: plainRule(p.referrerReward) || { type: 'flat', value: REWARD, maxAmount: 0 },
    friendReward: plainRule(p.friendReward) || { type: 'flat', value: REWARD, maxAmount: 0 },
    minTripAmount: p.minTripAmount || 0,
    joinWindowDays: p.joinWindowDays || 30,
    maxRewardsPerReferrer: p.maxRewardsPerReferrer || 0,
    terms: p.terms || '',
  };
}

/** ₹ for a rule on a trip fare: flat value, or % of the fare capped at maxAmount. */
function rewardFor(rule, fare) {
  if (!rule || !rule.value) return 0;
  if (rule.type === 'percent') {
    const v = Math.round((fare * rule.value) / 100);
    return rule.maxAmount ? Math.min(v, rule.maxAmount) : v;
  }
  return rule.value;
}

/** "₹100" or "10% of the first trip (up to ₹200)". */
function ruleText(rule) {
  if (!rule || !rule.value) return '';
  if (rule.type === 'percent') return `${rule.value}% of the first trip${rule.maxAmount ? ` (up to ${inr(rule.maxAmount)})` : ''}`;
  return inr(rule.value);
}

/** Shown before the trip: exact for flat, "up to" (or %) for percent. */
const pendingAmount = (rule) => (!rule ? 0 : rule.type === 'percent' ? rule.maxAmount || 0 : rule.value);

async function ensureCode(user) {
  if (user.referralCode) return user.referralCode;
  const stem = ((user.firstName || '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 5)) || 'LAZY';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 5; i++) {
    const code = `${stem}${Array.from(crypto.randomBytes(4), (b) => alphabet[b % alphabet.length]).join('')}`;
    // eslint-disable-next-line no-await-in-loop
    if (await ReferralCode.exists({ code })) continue; // never clash with an admin code
    // eslint-disable-next-line no-await-in-loop
    const r = await User.updateOne({ _id: user._id, referralCode: { $exists: false } }, { $set: { referralCode: code } }).catch((e) => {
      if (e.code === 11000) return null;
      throw e;
    });
    if (r?.modifiedCount) { user.referralCode = code; return code; }
    // eslint-disable-next-line no-await-in-loop
    const fresh = await User.findById(user._id).select('referralCode').lean();
    if (fresh?.referralCode) { user.referralCode = fresh.referralCode; return fresh.referralCode; }
  }
  throw new ApiError(500, 'Could not create your referral code. Please try again.');
}

/** The friend's first completed trip (travelled, not cancelled) costing at least [min]. */
const firstTrip = (userId, now, min = 0) => Booking.findOne({
  user: userId, status: 'confirmed', ...require('../utils/departure').leftFilter(now), ...(min > 0 ? { 'fare.total': { $gte: min } } : {}),
}).sort({ departureAt: 1 }).select('_id bookingNo fare.total').lean();

/** Rules for a referral made before rules were stored: the old fixed ₹100 each. */
const rulesOf = (r) => (r.rules && (r.rules.friend || r.rules.referrer)
  ? { referrer: plainRule(r.rules.referrer), friend: plainRule(r.rules.friend), minTripAmount: r.rules.minTripAmount || 0 }
  : { referrer: r.source === 'admin' ? null : { type: 'flat', value: REWARD, maxAmount: 0 }, friend: { type: 'flat', value: REWARD, maxAmount: 0 }, minTripAmount: 0 });

/** Gives the rewards of pending referrals that touch this customer whose friend has now travelled. */
async function settle(user) {
  const now = new Date();
  const pending = await Referral.find({ status: 'pending', $or: [{ referrer: user._id }, { referee: user._id }] }).lean();
  for (const r of pending) {
    const rules = rulesOf(r);
    // eslint-disable-next-line no-await-in-loop
    const trip = await firstTrip(r.referee, now, rules.minTripAmount);
    if (!trip) continue;
    const fare = trip.fare?.total || 0;
    const referrerReward = r.referrer ? rewardFor(rules.referrer, fare) : 0;
    const refereeReward = rewardFor(rules.friend, fare);
    // eslint-disable-next-line no-await-in-loop
    const done = await Referral.updateOne({ _id: r._id, status: 'pending' }, {
      $set: { status: 'rewarded', referrerReward, refereeReward, rewardAmount: refereeReward, booking: trip._id, rewardedAt: now },
    });
    if (!done.modifiedCount) continue;
    // eslint-disable-next-line no-await-in-loop
    const [referrer, referee] = await Promise.all([
      r.referrer ? User.findById(r.referrer).select('firstName lastName').lean() : null,
      User.findById(r.referee).select('firstName lastName').lean(),
    ]);
    const msgs = [];
    if (r.referrer && referrerReward > 0) {
      msgs.push(notifyCustomer(r.referrer, { type: 'referral_reward', title: `You earned ${inr(referrerReward)} 🎉`, message: `${shortName(referee)} completed their first trip with your referral code.` }));
    }
    if (refereeReward > 0) {
      msgs.push(notifyCustomer(r.referee, {
        type: 'referral_reward',
        title: `You earned ${inr(refereeReward)} 🎉`,
        message: r.referrer ? `Thanks for joining with ${shortName(referrer)}'s code and completing your first trip.` : `Thanks for joining with code ${r.code} and completing your first trip.`,
      }));
    }
    // eslint-disable-next-line no-await-in-loop
    await Promise.all(msgs);
  }
}

/** Why this customer cannot enter a code now (null = they can). */
async function applyBlocker(user, prog) {
  if (!prog.enabled) return 'Refer & Earn is paused right now.';
  if (await Referral.exists({ referee: user._id, status: { $ne: 'cancelled' } })) return 'You have already used a referral code.';
  if (Date.now() - new Date(user.createdAt).getTime() > prog.joinWindowDays * 86400 * 1000) return `Referral codes can be used within ${prog.joinWindowDays} days of signing up.`;
  if (await firstTrip(user._id, new Date())) return 'Referral codes are only for your first trip.';
  return null;
}

/** The friend's side of a referral, for the history list. */
const friendAmount = (r) => (r.status === 'rewarded' ? (isNew(r) ? r.refereeReward || 0 : r.rewardAmount) : pendingAmount(rulesOf(r).friend));
const isNew = (r) => Boolean(r.rules && (r.rules.friend || r.rules.referrer)); // older records: ₹rewardAmount each side
const referrerAmount = (r) => (r.status === 'rewarded' ? (isNew(r) ? r.referrerReward || 0 : r.rewardAmount) : pendingAmount(rulesOf(r).referrer));

/** GET /customer/referral — everything the Refer & Earn screen shows. */
async function summary(user) {
  const prog = await program();
  const code = await ensureCode(user);
  await settle(user);
  const [mine, joined, blocker] = await Promise.all([
    Referral.find({ referrer: user._id, status: { $ne: 'cancelled' } }).sort({ createdAt: -1 }).populate('referee', 'firstName lastName').lean(),
    Referral.findOne({ referee: user._id, status: { $ne: 'cancelled' } }).populate('referrer', 'firstName lastName').lean(),
    applyBlocker(user, prog),
  ]);
  const history = [
    ...mine.map((r) => ({
      _id: r._id, type: 'friend', friendName: shortName(r.referee), status: r.status,
      amount: referrerAmount(r),
      title: r.status === 'rewarded' ? 'Reward Earned' : 'Waiting for first trip',
      subtitle: r.status === 'rewarded' ? `For ${shortName(r.referee)}'s first trip` : `${shortName(r.referee)} joined with your code`,
      date: r.rewardedAt || r.createdAt,
    })),
    ...(joined ? [{
      _id: joined._id, type: 'welcome', friendName: joined.referrer ? shortName(joined.referrer) : joined.code, status: joined.status,
      amount: friendAmount(joined),
      title: joined.status === 'rewarded' ? 'Welcome Reward' : 'Welcome reward pending',
      subtitle: joined.status === 'rewarded'
        ? `Joined with ${joined.referrer ? `${shortName(joined.referrer)}'s code` : `code ${joined.code}`}`
        : 'Complete your first trip to get it',
      date: joined.rewardedAt || joined.createdAt,
    }] : []),
  ].filter((h) => h.status !== 'rewarded' || h.amount > 0).sort((a, b) => new Date(b.date) - new Date(a.date));
  const earned = history.filter((h) => h.status === 'rewarded').reduce((a, h) => a + h.amount, 0);
  // Invites point to the app on Play Store; the code travels in the install referrer too.
  const link = `${env.playStoreUrl}&referrer=${encodeURIComponent(`ref=${code}`)}`;
  const you = ruleText(prog.referrerReward);
  const friend = ruleText(prog.friendReward);
  return {
    enabled: prog.enabled,
    code,
    link,
    shareText: `Book bus tickets on LazyBus with my code ${code}${friend ? ` and get ${friend}` : ''} after your first trip! Download the app: ${link}`,
    rewardPerReferral: pendingAmount(prog.referrerReward),
    reward: { you: prog.referrerReward, friend: prog.friendReward, youText: you, friendText: friend },
    minTripAmount: prog.minTripAmount,
    joinWindowDays: prog.joinWindowDays,
    terms: prog.terms,
    stats: { invited: mine.length, completed: mine.filter((r) => r.status === 'rewarded').length, totalEarned: earned, pending: history.filter((h) => h.status === 'pending').reduce((a, h) => a + h.amount, 0) },
    history,
    referredBy: joined ? { name: joined.referrer ? shortName(joined.referrer) : joined.code, code: joined.code, status: joined.status } : null,
    canApplyCode: !blocker,
    applyBlockedReason: blocker,
  };
}

/** An admin code that can be used today, or null. */
async function liveAdminCode(c) {
  const today = todayIST();
  const doc = await ReferralCode.findOne({ code: c }).lean();
  if (!doc) return null;
  if (doc.status !== 'active' || (doc.validFrom && doc.validFrom > today) || (doc.validTo && doc.validTo < today)) {
    throw ApiError.badRequest('This referral code is not active.');
  }
  if (doc.usageLimit && doc.usedCount >= doc.usageLimit) throw ApiError.badRequest('This referral code has reached its limit.');
  return doc;
}

/** POST /customer/referral/apply { code } — the new customer enters a friend's (or an admin) code. */
async function apply(user, { code }) {
  const c = code.trim().toUpperCase();
  const prog = await program();
  const blocker = await applyBlocker(user, prog);
  if (blocker) throw ApiError.badRequest(blocker);

  const admin = await liveAdminCode(c);
  let record;
  if (admin) {
    // Count the use first (fails if someone else just took the last one).
    const took = await ReferralCode.updateOne(
      { _id: admin._id, ...(admin.usageLimit ? { usedCount: { $lt: admin.usageLimit } } : {}) },
      { $inc: { usedCount: 1 } },
    );
    if (!took.modifiedCount) throw ApiError.badRequest('This referral code has reached its limit.');
    record = { source: 'admin', adminCode: admin._id, referee: user._id, code: c, rules: { referrer: null, friend: plainRule(admin.friendReward), minTripAmount: prog.minTripAmount } };
  } else {
    const referrer = await User.findOne({ referralCode: c, role: 'customer', status: 'active' }).select('_id firstName lastName').lean();
    if (!referrer) throw ApiError.badRequest('This referral code is not valid.');
    if (String(referrer._id) === String(user._id)) throw ApiError.badRequest('You cannot use your own referral code.');
    if (await Referral.exists({ referrer: user._id, referee: referrer._id })) throw ApiError.badRequest('You cannot use the code of a friend you referred.');
    // The sharer stops earning once they reach the limit; the friend still gets their reward.
    const limitReached = prog.maxRewardsPerReferrer > 0
      && (await Referral.countDocuments({ referrer: referrer._id, status: { $ne: 'cancelled' } })) >= prog.maxRewardsPerReferrer;
    record = { source: 'customer', referrer: referrer._id, referee: user._id, code: c, rules: { referrer: limitReached ? null : prog.referrerReward, friend: prog.friendReward, minTripAmount: prog.minTripAmount } };
  }
  try {
    // A cancelled earlier use doesn't block a new one.
    await Referral.deleteOne({ referee: user._id, status: 'cancelled' });
    await Referral.create(record);
  } catch (e) {
    if (admin) await ReferralCode.updateOne({ _id: admin._id }, { $inc: { usedCount: -1 } });
    if (e.code === 11000) throw ApiError.badRequest('You have already used a referral code.');
    throw e;
  }
  return summary(user);
}

/** Public settings for the apps: whether Refer & Earn shows and what it offers. */
async function publicInfo() {
  const p = await program();
  return { enabled: p.enabled, you: p.referrerReward, friend: p.friendReward, youText: ruleText(p.referrerReward), friendText: ruleText(p.friendReward) };
}

module.exports = { summary, apply, settle, ensureCode, program, rewardFor, ruleText, pendingAmount, publicInfo, REWARD };
