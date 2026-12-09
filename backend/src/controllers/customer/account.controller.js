const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const account = require('../../services/account.service');
const notifications = require('../../services/notification.service');
const ApiError = require('../../utils/ApiError');
const push = require('../../services/push.service');

exports.summary = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Profile summary fetched', data: await account.summary(req.user) });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await account.updateProfile(req.user, req.body);
  sendSuccess(res, { message: 'Profile updated', data: { user: user.toPublicJSON() } });
});

exports.getPreferences = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Preferences fetched', data: { preferences: account.preferencesOf(req.user) } });
});

exports.updatePreferences = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Preferences saved', data: { preferences: await account.updatePreferences(req.user, req.body) } });
});

exports.listSessions = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Login activity fetched', data: { sessions: await account.listSessions(req.user, req.auth.sessionId) } });
});

exports.revokeSession = asyncHandler(async (req, res) => {
  await account.revokeSession(req.user, req.params.id, req.auth.sessionId);
  sendSuccess(res, { message: 'That device has been logged out.' });
});

exports.revokeOtherSessions = asyncHandler(async (req, res) => {
  const r = await account.revokeOtherSessions(req.user, req.auth.sessionId);
  sendSuccess(res, { message: r.revoked ? `Logged out of ${r.revoked} other device(s).` : 'No other device was logged in.', data: r });
});

/** Saved passengers / addresses: same five handlers for both. */
const crud = (svc, label, key, plural) => ({
  list: asyncHandler(async (req, res) => sendSuccess(res, { message: `${label} list fetched`, data: { [plural]: await svc.list(req.user) } })),
  create: asyncHandler(async (req, res) => sendSuccess(res, { statusCode: 201, message: `${label} saved`, data: { [key]: await svc.create(req.user, req.body) } })),
  update: asyncHandler(async (req, res) => sendSuccess(res, { message: `${label} updated`, data: { [key]: await svc.update(req.user, req.params.id, req.body) } })),
  remove: asyncHandler(async (req, res) => { await svc.remove(req.user, req.params.id); sendSuccess(res, { message: `${label} deleted` }); }),
});
exports.passengers = crud(account.passengers, 'Passenger', 'passenger', 'passengers');
exports.addresses = crud(account.addresses, 'Address', 'address', 'addresses');

exports.listNotifications = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Notifications fetched', data: await notifications.customerList(req.user, req.query) });
});

exports.markNotificationsRead = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Marked as read', data: await notifications.customerMarkRead(req.user, req.body) });
});

exports.deleteAccount = asyncHandler(async (req, res) => {
  if (req.body?.confirm !== 'DELETE') throw ApiError.badRequest('Type DELETE to confirm.');
  sendSuccess(res, { message: 'Your account has been deleted.', data: await account.deleteAccount(req.user) });
});

exports.registerPushToken = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Push notifications on for this phone', data: await push.register(req.user, req.auth.sessionId, req.body) });
});

exports.removePushToken = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Push notifications off for this phone', data: await push.unregister(req.user, req.body) });
});
