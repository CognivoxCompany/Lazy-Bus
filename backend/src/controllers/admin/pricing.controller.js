const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const pricing = require('../../services/pricing.service');

exports.preview = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Fare preview fetched', data: await pricing.preview(req.query) });
});

exports.bulkAdjust = asyncHandler(async (req, res) => {
  if (req.body.percent === 0) throw ApiError.badRequest('Percent change cannot be 0.');
  const result = await pricing.bulkAdjust(req.body, req.user._id);
  sendSuccess(res, { message: req.body.dryRun ? 'Bulk change preview' : `Base fare updated on ${result.changed} schedule(s)`, data: result });
});

exports.history = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Price history fetched', data: await pricing.history(req.query) });
});

exports.getDynamic = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Dynamic pricing fetched', data: { dynamicPricing: await pricing.getDynamic() } });
});

exports.setDynamic = asyncHandler(async (req, res) => {
  const tiers = req.body.tiers || [];
  if (new Set(tiers.map((t) => t.occupancy)).size !== tiers.length) throw ApiError.badRequest('Each tier needs a different occupancy %.');
  sendSuccess(res, { message: 'Dynamic pricing saved', data: { dynamicPricing: await pricing.setDynamic(req.body, req.user._id) } });
});
