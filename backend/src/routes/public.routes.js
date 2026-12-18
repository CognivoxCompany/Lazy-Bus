const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const pub = require('../services/public.service');
const trips = require('../services/trip.service');
const ratings = require('../services/rating.service');
const { publicOffers } = require('../services/coupon.service');
const { publicContent } = require('../services/content.service');
const { getPublicSettings } = require('../services/settings.service');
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


// "Recommended for you": routes near the customer's saved address (?places=city,area,landmark,state).
router.get('/recommended-routes', asyncHandler(async (req, res) => {
  cache(res);
  // Skip numbers, PIN codes and "India"; keep up to 12 places.
  const places = String(req.query.places || '').split(',')
    .map((s) => s.replace(/\b\d{6}\b/g, '').trim().slice(0, 80))
    .filter((s) => /[a-z]{3}/i.test(s) && s.toLowerCase() !== 'india')
    .slice(0, 12);
  sendSuccess(res, { message: 'Recommended routes fetched', data: { items: await pub.recommendedRoutes(places) } });
}));

// App home screen in one call: settings, search cities, popular routes, banners and top offers.
router.get('/home', asyncHandler(async (req, res) => {
  cache(res);
  const [settings, cities, popularRoutes, content, offers, referral] = await Promise.all([
    getPublicSettings(), pub.cities(), pub.popularRoutes(), publicContent(), publicOffers(), require('../services/referral.service').publicInfo(),
  ]);
  sendSuccess(res, {
    message: 'Home fetched',
    data: {
      settings, cities, popularRoutes, referral,
      banners: content.banners.filter((b) => b.placement === 'home_hero'),
      offerBanners: content.banners.filter((b) => b.placement === 'offers'),
      offers: offers.slice(0, 5),
    },
  });
}));

// Offers & Coupons screen
router.get('/offers', asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'public, max-age=60');
  sendSuccess(res, { message: 'Offers fetched', data: { items: await publicOffers() } });
}));

// Customer's boarding / dropping stop names (?boarding=&dropping=); empty = whole route.
const stopsQuery = (q) => ({
  boarding: typeof q.boarding === 'string' ? q.boarding.trim().slice(0, 120) : '',
  dropping: typeof q.dropping === 'string' ? q.dropping.trim().slice(0, 120) : '',
});

// Bus search, trip details and seat map (customer app + website). Seat availability changes fast: no caching.
router.get('/trips', asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Buses fetched', data: await trips.search(req.query) });
}));
router.get('/trips/:scheduleId', asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Trip fetched', data: await trips.details(req.params.scheduleId, req.query.date, stopsQuery(req.query)) });
}));
router.get('/trips/:scheduleId/reviews', asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Reviews fetched', data: await ratings.scheduleReviews(req.params.scheduleId, req.query) });
}));
router.get('/trips/:scheduleId/seats', optionalAuth, asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Seats fetched', data: await trips.seats(req.params.scheduleId, req.query.date, req.user?._id, stopsQuery(req.query)) });
}));

module.exports = router;
