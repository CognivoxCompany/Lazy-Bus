const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const svc = require('../../services/notification.service');

exports.list = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Notifications fetched', data: await svc.list(req.query, req.user._id) });
});
exports.markRead = asyncHandler(async (req, res) => {
  const r = await svc.markRead(req.body, req.user._id);
  sendSuccess(res, { message: `${r.updated} marked as read`, data: r });
});
exports.remove = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  sendSuccess(res, { message: 'Notification deleted' });
});
exports.audience = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Audience counted', data: { recipients: await svc.audienceCount(req.query) } });
});
exports.broadcast = asyncHandler(async (req, res) => {
  const item = await svc.broadcast(req.body, req.user._id);
  sendSuccess(res, { statusCode: 201, message: `Broadcast saved for ${item.recipients} customer(s)`, data: { item } });
});
exports.search = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Search results', data: await svc.globalSearch(req.query.q) });
});
