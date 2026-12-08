const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const support = require('../../services/support.service');
const ratings = require('../../services/rating.service');

/* Admin: support requests / feedback inbox and trip review moderation. */

exports.listSupport = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Support inbox fetched', data: await support.adminList(req.query) }));
exports.getSupport = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Support request fetched', data: { item: await support.adminGet(req.params.id) } }));
exports.replySupport = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Reply sent to the customer', data: { item: await support.adminReply(req.params.id, req.body, req.user) } }));
exports.setSupportStatus = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Status updated', data: { item: await support.adminSetStatus(req.params.id, req.body) } }));
exports.listRatings = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Ratings fetched', data: await ratings.adminList(req.query) }));
exports.setRatingStatus = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Rating updated', data: { item: await ratings.adminSetStatus(req.params.id, req.body) } }));
