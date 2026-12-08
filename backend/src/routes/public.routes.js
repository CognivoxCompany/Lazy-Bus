const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const pub = require('../services/public.service');
const trips = require('../services/trip.service');
const { optionalAuth } = require('../middlewares/auth.middleware');

/** No login needed: data the customer website shows before sign-in. */
const router = express.Router();
const cache = (res) => res.set('Cache-Control', 'public, max-age=120');

router.get('/cities', asyncHandler(async (req, res) => {
  cache(res);
  sendSuccess(res, { message: 'Cities fetched', data: await pub.cities() });
}));
router.get('/popular-routes', asyncHandler(async (req, res) => {
  cache(res);
  sendSuccess(res, { message: 'Popular routes fetched', data: { items: await pub.popularRoutes() } });
}));


// Bus search, trip details and seat map (customer app + website). Seat availability changes fast: no caching.
router.get('/trips', asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Buses fetched', data: await trips.search(req.query) });
}));
router.get('/trips/:scheduleId', asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Trip fetched', data: await trips.details(req.params.scheduleId, req.query.date) });
}));
router.get('/trips/:scheduleId/seats', optionalAuth, asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Seats fetched', data: await trips.seats(req.params.scheduleId, req.query.date, req.user?._id) });
}));

module.exports = router;
