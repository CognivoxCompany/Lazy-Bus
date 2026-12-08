const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const pub = require('../services/public.service');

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

module.exports = router;
