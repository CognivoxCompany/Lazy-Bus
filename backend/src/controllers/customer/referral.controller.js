const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const referralService = require('../../services/referral.service');

exports.referral = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Referral details fetched', data: await referralService.summary(req.user) });
});

exports.applyReferral = asyncHandler(async (req, res) => {
  sendSuccess(res, {
    message: 'Referral code applied. You both get the reward after your first trip.',
    data: await referralService.apply(req.user, req.body),
  });
});
