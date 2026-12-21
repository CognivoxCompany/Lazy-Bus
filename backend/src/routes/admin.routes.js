const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { uploadProfilePhoto, imageUpload } = require('../middlewares/upload.middleware');
const { authLimiter, otpSendLimiter, otpVerifyLimiter } = require('../middlewares/rateLimit.middleware');
const { normalizeEmail } = require('../validators/auth.validator');
const pv = require('../validators/profile.validator');
const { updateSettingsSchema } = require('../validators/settings.validator');
const settingsCtrl = require('../controllers/admin/settings.controller');
const fleet = require('../services/fleet.service');
const fv = require('../validators/fleet.validator');
const bv = require('../validators/booking.validator');
const fleetCtrl = require('../controllers/admin/fleet.controller');
const { crudController } = fleetCtrl;
const bookingCtrl = require('../controllers/admin/booking.controller');
const dashboardCtrl = require('../controllers/admin/dashboard.controller');
const authCtrl = require('../controllers/admin/auth.controller');
const profileCtrl = require('../controllers/admin/profile.controller');
const usersCtrl = require('../controllers/admin/users.controller');
const staff = require('../services/staff.service');
const pricing = require('../services/pricing.service');
const pricingCtrl = require('../controllers/admin/pricing.controller');
const pv2 = require('../validators/pricing.validator');
const couponService = require('../services/coupon.service');
const couponCtrl = require('../controllers/admin/coupon.controller');
const cv = require('../validators/coupon.validator');
const uv = require('../validators/users.validator');
const notifCtrl = require('../controllers/admin/notification.controller');
const nv = require('../validators/notification.validator');
const contentService = require('../services/content.service');
const contentCtrl = require('../controllers/admin/content.controller');
const ctv = require('../validators/content.validator');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/dashboard-access', authCtrl.dashboardAccess);

// Admin profile
router.get('/profile', profileCtrl.getProfile);
router.patch('/profile', validate(pv.updateProfileSchema), profileCtrl.updateProfile);
router.post('/profile/photo', authLimiter, uploadProfilePhoto, profileCtrl.uploadPhoto);
router.delete('/profile/photo', profileCtrl.removePhoto);
router.post('/profile/email/send-otp', otpSendLimiter, validate(pv.emailChangeSendSchema), normalizeEmail, profileCtrl.sendEmailChangeOtp);
router.post('/profile/email/verify', otpVerifyLimiter, validate(pv.emailChangeVerifySchema), normalizeEmail, profileCtrl.verifyEmailChange);
router.post('/profile/phone', authLimiter, validate(pv.phoneChangeSchema), profileCtrl.changePhone);

// Platform settings
router.get('/settings', settingsCtrl.getSettings);
router.patch('/settings', validate(updateSettingsSchema), settingsCtrl.updateSettings);

// Dashboard
router.get('/dashboard', dashboardCtrl.getDashboard);
router.get('/reports', dashboardCtrl.getReport);

// Notifications + topbar search
router.get('/search', notifCtrl.search);
router.get('/notifications', notifCtrl.list);
router.post('/notifications/read', validate(nv.markReadSchema), notifCtrl.markRead);
router.get('/notifications/audience', notifCtrl.audience);
router.post('/notifications/broadcast', validate(nv.broadcastSchema), notifCtrl.broadcast);
router.delete('/notifications/:id', notifCtrl.remove);

// Fleet: operators, buses, routes, schedules (same REST shape for each)
const mount = (path, service, label, v) => {
  const c = crudController(service, label);
  router.get(`/${path}`, c.list);
  router.post(`/${path}`, validate(v.create), c.create);
  router.get(`/${path}/:id`, c.get);
  router.patch(`/${path}/:id`, validate(v.update), c.update);
  router.delete(`/${path}/:id`, c.remove);
};
// Bus meta + images (before the generic /buses/:id routes)
router.get('/buses/meta', fleetCtrl.busMeta);
router.get('/routes/stops', fleetCtrl.listStops);
router.post('/buses/:id/image', authLimiter, imageUpload('image'), fleetCtrl.uploadBusImage);
router.delete('/buses/:id/image', fleetCtrl.removeBusImage);
mount('operators', fleet.operators, 'Operator', fv.operator);
mount('buses', fleet.buses, 'Bus', fv.bus);
mount('routes', fleet.routes, 'Route', fv.route);
// Same bus on two trips at once: warning only (before /schedules/:id)
router.get('/schedules/bus-check', fleetCtrl.busCheck);
mount('schedules', fleet.schedules, 'Schedule', fv.schedule);
mount('drivers', staff.drivers, 'Driver', fv.driver);
mount('conductors', staff.conductors, 'Conductor', fv.conductor);

// Pricing: fare rules, preview, bulk change, history, dynamic surge
router.get('/pricing/preview', pricingCtrl.preview);
router.post('/pricing/bulk-adjust', validate(pv2.bulkAdjustSchema), pricingCtrl.bulkAdjust);
router.get('/pricing/history', pricingCtrl.history);
router.get('/pricing/dynamic', pricingCtrl.getDynamic);
router.put('/pricing/dynamic', validate(pv2.dynamicSchema), pricingCtrl.setDynamic);
mount('fare-rules', pricing.fareRules, 'Fare rule', pv2.fareRule);

// Coupons
router.get('/coupons/report', couponCtrl.report);
mount('coupons', couponService.coupons, 'Coupon', cv.coupon);

// Refer & Earn: programme settings, admin codes, every referral
const referralAdmin = require('../services/referralAdmin.service');
const referralCtrl = require('../controllers/admin/referral.controller');
const rv = require('../validators/referral.validator');
router.get('/referral-program', referralCtrl.getProgram);
router.put('/referral-program', validate(rv.programSchema), referralCtrl.setProgram);
router.get('/referrals', referralCtrl.list);
router.post('/referrals/:id/cancel', validate(rv.cancelSchema), referralCtrl.cancel);
mount('referral-codes', referralAdmin.codes, 'Referral code', rv.code);

// Content management (banners, FAQs, legal pages)
router.post('/content/banners/:id/image', authLimiter, imageUpload('image'), contentCtrl.uploadBannerImage);
router.delete('/content/banners/:id/image', contentCtrl.removeBannerImage);
mount('content/banners', contentService.banners, 'Banner', ctv.banner);
mount('content/faqs', contentService.faqs, 'FAQ', ctv.faq);
router.get('/content/pages', contentCtrl.listPages);
router.put('/content/pages/:slug', validate(ctv.pageSchema), contentCtrl.savePage);
router.get('/schedules/:id/seats', bookingCtrl.seatMap);

// Bookings
router.get('/bookings', bookingCtrl.list);
router.post('/bookings', validate(bv.createBookingSchema), bookingCtrl.create);
router.post('/bookings/quote', validate(bv.quoteBookingSchema), bookingCtrl.quote);
router.get('/bookings/:id', bookingCtrl.get);
router.post('/bookings/:id/cancel', validate(bv.cancelBookingSchema), bookingCtrl.cancel);
router.get('/cancel-requests', bookingCtrl.cancelRequests);
router.post('/cancel-requests/:id/approve', validate(bv.approveCancelSchema), bookingCtrl.approveCancel);
router.post('/cancel-requests/:id/reject', validate(bv.rejectCancelSchema), bookingCtrl.rejectCancel);
router.post('/bookings/:id/reschedule', validate(bv.rescheduleBookingSchema), bookingCtrl.reschedule);
router.get('/trips', bookingCtrl.searchTrips);

// Day-of-travel work on one trip (schedule + date): chart, cancel, delay, seat blocks, crew, boarding check.
const tripOps = require('../controllers/admin/tripOps.controller');
const tov = require('../validators/tripOps.validator');
const T = '/trip-ops/:scheduleId/:date';
router.get('/trip-ops', tripOps.list);
router.get(T, tripOps.manifest);
router.post(`${T}/cancel`, validate(tov.cancelSchema), tripOps.cancel);
router.post(`${T}/reopen`, tripOps.reopen);
router.post(`${T}/delay`, validate(tov.delaySchema), tripOps.delay);
router.post(`${T}/blocks`, validate(tov.blockSchema), tripOps.block);
router.delete(`${T}/blocks/:blockId`, tripOps.unblock);
router.put(`${T}/crew`, validate(tov.crewSchema), tripOps.crew);
router.post(`${T}/boarding`, validate(tov.boardingSchema), tripOps.boarding);
router.get('/payments', bookingCtrl.listPayments);

// Users (customers + admins). Admins are only created via the seed script.
router.get('/users', usersCtrl.list);
router.get('/users/:id', usersCtrl.get);
router.patch('/users/:id/status', validate(uv.userStatusSchema), usersCtrl.setStatus);

// Support inbox (customer requests + feedback) and trip review moderation
const engageCtrl = require('../controllers/admin/engage.controller');
const ev = require('../validators/engage.validator');
router.get('/support', engageCtrl.listSupport);
router.get('/support/:id', engageCtrl.getSupport);
router.post('/support/:id/reply', validate(ev.adminReplySchema), engageCtrl.replySupport);
router.patch('/support/:id', validate(ev.statusSchema), engageCtrl.setSupportStatus);
router.get('/ratings', engageCtrl.listRatings);
router.patch('/ratings/:id', validate(ev.ratingStatusSchema), engageCtrl.setRatingStatus);

module.exports = router;
