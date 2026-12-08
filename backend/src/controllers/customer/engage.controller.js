const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const support = require('../../services/support.service');
const ratings = require('../../services/rating.service');
const referral = require('../../services/referral.service');

/* Customer app: Help & Support, trip ratings, Refer & Earn. */

exports.sendFeedback = asyncHandler(async (req, res) => {
  sendSuccess(res, { statusCode: 201, message: 'Thanks for your feedback!', data: { feedback: await support.sendFeedback(req.user, req.body) } });
});

exports.createRequest = asyncHandler(async (req, res) => {
  const request = await support.createRequest(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: `Request ${request.ticketNo} raised. Our team will get back to you shortly.`, data: { request } });
});

exports.listRequests = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Support requests fetched', data: await support.myRequests(req.user, req.query) });
});

exports.getRequest = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Support request fetched', data: { request: await support.myRequest(req.user, req.params.id) } });
});

exports.replyRequest = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Reply sent', data: { request: await support.customerReply(req.user, req.params.id, req.body) } });
});

exports.rateBooking = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Thanks for rating your trip!', data: { rating: await ratings.rateBooking(req.user, req.params.id, req.body) } });
});

exports.getBookingRating = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Rating fetched', data: await ratings.myRating(req.user, req.params.id) });
});

exports.referral = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Referral details fetched', data: await referral.summary(req.user) });
});

exports.applyReferral = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Referral code applied. You both get the reward after your first trip.', data: await referral.apply(req.user, req.body) });
});
