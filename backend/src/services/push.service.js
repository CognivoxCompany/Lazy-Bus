const admin = require('firebase-admin');
const PushToken = require('../models/PushToken');
const Session = require('../models/Session');
const User = require('../models/User');
const { initFirebaseAdmin } = require('../config/firebase');

/* Push notifications to the customer app over Firebase Cloud Messaging. Sending never throws. */

const PER_USER_LIMIT = 10; // phones per account
const CHANNEL = 'lazybus_updates'; // created by the Android app (MainActivity)
const DEAD = new Set(['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument']);

let messaging = null;
let disabled = false;
function fcm() {
  if (messaging || disabled) return messaging;
  try {
    messaging = initFirebaseAdmin(admin).messaging();
  } catch (e) {
    disabled = true; // no service account on this host: pushes are skipped, in-app notifications still work
    console.error('[push] disabled:', e.message);
  }
  return messaging;
}

/** POST /customer/push-token: the phone's FCM token for this login. */
async function register(user, sessionId, { token, platform = 'android' }) {
  await PushToken.findOneAndUpdate(
    { token },
    { $set: { user: user._id, session: sessionId, platform, lastSeenAt: new Date() } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  // Keep the newest few phones per account.
  const old = await PushToken.find({ user: user._id }).sort({ lastSeenAt: -1 }).skip(PER_USER_LIMIT).select('_id').lean();
  if (old.length) await PushToken.deleteMany({ _id: { $in: old.map((t) => t._id) } });
  return { registered: true };
}

/** POST /customer/push-token/remove: the app is logging out on this phone. */
async function unregister(user, { token }) {
  const r = await PushToken.deleteOne({ token, user: user._id });
  return { removed: r.deletedCount };
}

/** Logout / revoked session: that phone stops getting pushes. */
async function forgetSessions(sessionIds) {
  if (sessionIds?.length) await PushToken.deleteMany({ session: { $in: sessionIds } });
}

/** Tokens of these users whose login is still active and who allow push notifications. */
async function liveTokens(userIds) {
  if (!userIds.length) return [];
  const allowed = await User.find({ _id: { $in: userIds }, status: 'active', 'preferences.notifications.push': { $ne: false } }).distinct('_id');
  if (!allowed.length) return [];
  const tokens = await PushToken.find({ user: { $in: allowed } }).select('token session').lean();
  const live = new Set((await Session.find({
    _id: { $in: tokens.map((t) => t.session) }, revokedAt: null, expiresAt: { $gt: new Date() },
  }).distinct('_id')).map(String));
  return tokens.filter((t) => live.has(String(t.session))).map((t) => t.token);
}

/**
 * Sends one notification to users' phones. data values must be strings.
 * Tokens Firebase reports as dead are removed.
 */
async function sendToUsers(userIds, { title, body, data = {} }) {
  try {
    const m = fcm();
    if (!m) return { sent: 0, skipped: true };
    const tokens = await liveTokens([...new Set(userIds.map(String))]);
    let sent = 0;
    for (let i = 0; i < tokens.length; i += 500) {
      const batch = tokens.slice(i, i + 500);
      const res = await m.sendEachForMulticast({
        tokens: batch,
        notification: { title, body },
        data: Object.fromEntries(Object.entries(data).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])),
        android: { priority: 'high', notification: { channelId: CHANNEL, sound: 'default' } },
      });
      sent += res.successCount;
      const dead = res.responses.map((r, j) => (!r.success && DEAD.has(r.error?.code) ? batch[j] : null)).filter(Boolean);
      if (dead.length) await PushToken.deleteMany({ token: { $in: dead } });
    }
    return { sent, tokens: tokens.length };
  } catch (e) {
    console.error('[push] send failed:', e.message);
    return { sent: 0, error: true };
  }
}

module.exports = { register, unregister, forgetSessions, sendToUsers, liveTokens };
