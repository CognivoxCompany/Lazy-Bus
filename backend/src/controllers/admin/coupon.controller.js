const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const couponService = require('../../services/coupon.service');

exports.report = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Coupon report fetched', data: await couponService.report(req.query) });
});
