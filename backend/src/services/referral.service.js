const crypto = require('crypto');
const Referral = require('../models/Referral');
const User = require('../models/User');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { notifyCustomer } = require('./notification.service');

/*
 * Refer & Earn. Each customer gets a code; a new customer enters a friend's code once (within JOIN_DAYS of signing up,
 * before their first completed trip). When that first trip is completed, both get REWARD. Rewards are kept as earnings;
 * spending them comes with the wallet.
 */

const REWARD = 100;
const JOIN_DAYS = 30;
const inr = (n) => `₹${n}`;
const shortName = (u) => [u?.firstName, u?.lastName ? `${u.lastName[0]}.` : ''].filter(Boolean).join(' ') || 'A friend';

async function ensureCode(user) {
  if (user.referralCode) return user.referralCode;
  const stem = ((user.firstName || '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 5)) || 'LAZY';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 5; i++) {
    const code = `${stem}${Array.from(crypto.randomBytes(4), (b) => alphabet[b % alphabet.length]).join('')}`;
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

/** The friend's first completed trip (travelled, not cancelled). */
const firstTrip = (userId, now) => Booking.findOne({ user: userId, status: 'confirmed', departureAt: { $lte: now } })
  .sort({ departureAt: 1 }).select('_id bookingNo').lean();

/** Rewards pending referrals that touch this customer whose friend has now travelled. */
async function settle(user) {
  const now = new Date();
  const pending = await Referral.find({ status: 'pending', $or: [{ referrer: user._id }, { referee: user._id }] }).lean();
  for (const r of pending) {
    // eslint-disable-next-line no-await-in-loop
    const trip = await firstTrip(r.referee, now);
    if (!trip) continue;
    // eslint-disable-next-line no-await-in-loop
    const done = await Referral.updateOne({ _id: r._id, status: 'pending' }, { $set: { status: 'rewarded', rewardAmount: REWARD, booking: trip._id, rewardedAt: now } });
    if (!done.modifiedCount) continue;
    // eslint-disable-next-line no-await-in-loop
    const [referrer, referee] = await Promise.all([User.findById(r.referrer).select('firstName lastName').lean(), User.findById(r.referee).select('firstName lastName').lean()]);
    // eslint-disable-next-line no-await-in-loop
    await Promise.all([
      notifyCustomer(r.referrer, { type: 'referral_reward', title: `You earned ${inr(REWARD)} 🎉`, message: `${shortName(referee)} completed their first trip with your referral code.` }),
      notifyCustomer(r.referee, { type: 'referral_reward', title: `You earned ${inr(REWARD)} 🎉`, message: `Thanks for joining with ${shortName(referrer)}'s code and completing your first trip.` }),
    ]);
  }
}

/** Why this customer cannot enter a code now (null = they can). */
async function applyBlocker(user) {
  if (await Referral.exists({ referee: user._id })) return 'You have already used a referral code.';
  if (Date.now() - new Date(user.createdAt).getTime() > JOIN_DAYS * 86400 * 1000) return `Referral codes can be used within ${JOIN_DAYS} days of signing up.`;
  if (await firstTrip(user._id, new Date())) return 'Referral codes are only for your first trip.';
  return null;
}

/** GET /customer/referral — everything the Refer & Earn screen shows. */
async function summary(user) {
  const code = await ensureCode(user);
  await settle(user);
  const [mine, joined, blocker] = await Promise.all([
    Referral.find({ referrer: user._id }).sort({ createdAt: -1 }).populate('referee', 'firstName lastName').lean(),
    Referral.findOne({ referee: user._id }).populate('referrer', 'firstName lastName').lean(),
    applyBlocker(user),
  ]);
  const history = [
    ...mine.map((r) => ({
      _id: r._id, type: 'friend', friendName: shortName(r.referee), status: r.status,
      amount: r.status === 'rewarded' ? r.rewardAmount : REWARD,
      title: r.status === 'rewarded' ? 'Reward Earned' : 'Waiting for first trip',
      subtitle: r.status === 'rewarded' ? `For ${shortName(r.referee)}'s first trip` : `${shortName(r.referee)} joined with your code`,
      date: r.rewardedAt || r.createdAt,
    })),
    ...(joined ? [{
      _id: joined._id, type: 'welcome', friendName: shortName(joined.referrer), status: joined.status,
      amount: joined.status === 'rewarded' ? joined.rewardAmount : REWARD,
      title: joined.status === 'rewarded' ? 'Welcome Reward' : 'Welcome reward pending',
      subtitle: joined.status === 'rewarded' ? `Joined with ${shortName(joined.referrer)}'s code` : 'Complete your first trip to get it',
      date: joined.rewardedAt || joined.createdAt,
    }] : []),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));
  const earned = history.filter((h) => h.status === 'rewarded').reduce((a, h) => a + h.amount, 0);
  const link = `${env.siteUrl}/login?ref=${code}`;
  return {
    code,
    link,
    shareText: `Book bus tickets on LazyBus with my code ${code} and we both get ${inr(REWARD)} after your first trip! ${link}`,
    rewardPerReferral: REWARD,
    stats: { invited: mine.length, completed: mine.filter((r) => r.status === 'rewarded').length, totalEarned: earned, pending: history.filter((h) => h.status === 'pending').reduce((a, h) => a + h.amount, 0) },
    history,
    referredBy: joined ? { name: shortName(joined.referrer), code: joined.code, status: joined.status } : null,
    canApplyCode: !blocker,
    applyBlockedReason: blocker,
  };
}

/** POST /customer/referral/apply { code } — the new customer enters a friend's code. */
async function apply(user, { code }) {
  const c = code.trim().toUpperCase();
  const blocker = await applyBlocker(user);
  if (blocker) throw ApiError.badRequest(blocker);
  const referrer = await User.findOne({ referralCode: c, role: 'customer', status: 'active' }).select('_id firstName lastName').lean();
  if (!referrer) throw ApiError.badRequest('This referral code is not valid.');
  if (String(referrer._id) === String(user._id)) throw ApiError.badRequest('You cannot use your own referral code.');
  if (await Referral.exists({ referrer: user._id, referee: referrer._id })) throw ApiError.badRequest('You cannot use the code of a friend you referred.');
  try {
    await Referral.create({ referrer: referrer._id, referee: user._id, code: c });
  } catch (e) {
    if (e.code === 11000) throw ApiError.badRequest('You have already used a referral code.');
    throw e;
  }
  return summary(user);
}

module.exports = { summary, apply, settle, ensureCode, REWARD };
