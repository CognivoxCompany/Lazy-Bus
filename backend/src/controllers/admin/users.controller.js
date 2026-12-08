const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const svc = require('../../services/adminUsers.service');

exports.list = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Users fetched', data: await svc.listUsers(req.query) });
});

exports.get = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'User fetched', data: { user: await svc.getUser(req.params.id) } });
});

exports.setStatus = asyncHandler(async (req, res) => {
  const user = await svc.setStatus(req.params.id, req.body.status, req.user);
  sendSuccess(res, { message: user.status === 'blocked' ? 'User blocked' : 'User unblocked', data: { user } });
});
