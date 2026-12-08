const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getDashboard } = require('../../services/dashboard.service');

exports.getDashboard = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Dashboard fetched', data: await getDashboard(req.query.range || 'month') });
});
