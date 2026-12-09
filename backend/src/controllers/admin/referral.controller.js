const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const svc = require('../../services/referralAdmin.service');

exports.getProgram = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Refer & Earn settings fetched', data: { program: await svc.getProgram(), stats: await svc.stats() } });
});
exports.setProgram = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Refer & Earn settings saved', data: { program: await svc.setProgram(req.body, req.user._id) } });
});
exports.list = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Referrals fetched', data: await svc.listReferrals(req.query) });
});
exports.cancel = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Referral cancelled', data: { item: await svc.cancelReferral(req.params.id, req.body) } });
});
