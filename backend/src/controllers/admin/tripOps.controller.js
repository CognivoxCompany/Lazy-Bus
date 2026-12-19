const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const ops = require('../../services/tripOps.service');

const p = (req) => [req.params.scheduleId, req.params.date];

exports.list = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Trips fetched', data: { items: await ops.listTrips(req.query.date) } }));
exports.manifest = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Passenger chart fetched', data: await ops.manifest(...p(req)) }));
exports.cancel = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Trip cancelled', data: await ops.cancelTrip(...p(req), req.body, req.user) }));
exports.reopen = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Trip opened again', data: await ops.reopenTrip(...p(req)) }));
exports.delay = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Delay saved', data: await ops.delayTrip(...p(req), req.body) }));
exports.block = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Seats blocked', data: await ops.blockSeats(...p(req), req.body, req.user) }));
exports.unblock = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Seats released', data: await ops.unblockSeats(...p(req), req.params.blockId) }));
exports.crew = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Crew saved', data: await ops.setCrew(...p(req), req.body) }));
exports.boarding = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Saved', data: await ops.markBoarding(...p(req), req.body) }));
