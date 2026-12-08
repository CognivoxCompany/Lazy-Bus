const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const supportService = require('../../services/support.service');

exports.sendFeedback = asyncHandler(async (req, res) => {
  sendSuccess(res, {
    statusCode: 201,
    message: 'Thanks for your feedback!',
    data: { feedback: await supportService.sendFeedback(req.user, req.body) },
  });
});

exports.createRequest = asyncHandler(async (req, res) => {
  const request = await supportService.createRequest(req.user, req.body);
  sendSuccess(res, {
    statusCode: 201,
    message: `Request ${request.ticketNo} raised. Our team will get back to you shortly.`,
    data: { request },
  });
});

exports.listRequests = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Support requests fetched', data: await supportService.myRequests(req.user, req.query) });
});

exports.getRequest = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Support request fetched', data: { request: await supportService.myRequest(req.user, req.params.id) } });
});

exports.replyRequest = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Reply sent', data: { request: await supportService.customerReply(req.user, req.params.id, req.body) } });
});
