const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { uploadProfilePhoto } = require('../middlewares/upload.middleware');
const { authLimiter, otpSendLimiter, otpVerifyLimiter } = require('../middlewares/rateLimit.middleware');
const { normalizeEmail } = require('../validators/auth.validator');
const pv = require('../validators/profile.validator');
const authCtrl = require('../controllers/customer/auth.controller');
const profileCtrl = require('../controllers/customer/profile.controller');
const busCtrl = require('../controllers/customer/bus.controller');
const tv = require('../validators/trip.validator');
const bookingCtrl = require('../controllers/customer/booking.controller');
const accountCtrl = require('../controllers/customer/account.controller');
const av = require('../validators/account.validator');
const engageCtrl = require('../controllers/customer/engage.controller');
const supportCtrl = require('../controllers/customer/support.controller');
const referralCtrl = require('../controllers/customer/referral.controller');
const couponCtrl = require('../controllers/customer/coupon.controller');
const paymentCtrl = require('../controllers/customer/payment.controller');
const ev = require('../validators/engage.validator');

const router = express.Router();

router.use(protect, authorize('customer'));
router.get('/dashboard-access', authCtrl.dashboardAccess);

// Profile: header + stat tiles, Personal Information (name, mobile for bookings, gender, date of birth), photo & verified email/phone
router.get('/profile', profileCtrl.getProfile);
router.get('/profile/summary', accountCtrl.summary);
router.patch('/profile', validate(av.profileSchema), accountCtrl.updateProfile);
router.post('/profile/photo', authLimiter, uploadProfilePhoto, profileCtrl.uploadPhoto);
router.delete('/profile/photo', profileCtrl.removePhoto);
router.post('/profile/email/send-otp', otpSendLimiter, validate(pv.emailChangeSendSchema), normalizeEmail, profileCtrl.sendEmailChangeOtp);
router.post('/profile/email/verify', otpVerifyLimiter, validate(pv.emailChangeVerifySchema), normalizeEmail, profileCtrl.verifyEmailChange);
router.post('/profile/phone', authLimiter, validate(pv.phoneChangeSchema), profileCtrl.changePhone);
// Delete account (Play Store requirement): body { confirm: "DELETE" }
router.post('/account/delete', authLimiter, accountCtrl.deleteAccount);

// Settings: app preferences and notification switches
router.get('/preferences', accountCtrl.getPreferences);
router.patch('/preferences', validate(av.preferencesSchema), accountCtrl.updatePreferences);

// Settings → Login Activity
router.get('/sessions', accountCtrl.listSessions);
router.post('/sessions/revoke-others', accountCtrl.revokeOtherSessions);
router.delete('/sessions/:id', accountCtrl.revokeSession);

// Saved passengers (frequent travellers) and saved addresses
router.get('/passengers', accountCtrl.passengers.list);
router.post('/passengers', validate(av.passengerCreateSchema), accountCtrl.passengers.create);
router.patch('/passengers/:id', validate(av.passengerUpdateSchema), accountCtrl.passengers.update);
router.delete('/passengers/:id', accountCtrl.passengers.remove);
router.get('/addresses', accountCtrl.addresses.list);
router.post('/addresses', validate(av.addressCreateSchema), accountCtrl.addresses.create);
router.patch('/addresses/:id', validate(av.addressUpdateSchema), accountCtrl.addresses.update);
router.delete('/addresses/:id', accountCtrl.addresses.remove);

// Notifications: own booking messages + admin broadcasts
router.get('/notifications', accountCtrl.listNotifications);
router.post('/notifications/read', validate(av.markReadSchema), accountCtrl.markNotificationsRead);
// Push notifications: the phone's Firebase token for this login (removed on logout)
router.post('/push-token', validate(av.pushTokenSchema), accountCtrl.registerPushToken);
router.post('/push-token/remove', validate(av.pushTokenRemoveSchema), accountCtrl.removePushToken);


// Seat hold while booking (released automatically after a few minutes)
router.post('/seat-holds', validate(tv.holdSeatsSchema), busCtrl.holdSeats);
router.get('/seat-holds', busCtrl.myHold);
router.delete('/seat-holds', busCtrl.releaseHold);

// Booking: fare with coupon → checkout (seats reserved, Razorpay order) → verify payment → ticket
router.post('/bookings/quote', validate(tv.quoteSchema), bookingCtrl.quote);
router.post('/checkouts', validate(tv.checkoutSchema), bookingCtrl.createCheckout);
router.get('/checkouts/:id', bookingCtrl.getCheckout);
router.post('/checkouts/:id/abandon', bookingCtrl.abandon);
router.post('/checkouts/:id/verify-payment', validate(tv.verifyPaymentSchema), bookingCtrl.verifyPayment);
router.get('/bookings', bookingCtrl.listBookings);
router.get('/bookings/:id', bookingCtrl.getBooking);
router.post('/bookings/:id/cancel', validate(tv.cancelSchema), bookingCtrl.cancelBooking); // sends a cancel request
router.delete('/bookings/:id/cancel-request', bookingCtrl.withdrawCancel);
router.get('/bookings/:id/rating', engageCtrl.getBookingRating);
router.post('/bookings/:id/rating', validate(ev.rateSchema), engageCtrl.rateBooking);

// Coupons & Payment History
router.get('/coupons', couponCtrl.listOffers);
router.post('/coupons/validate', couponCtrl.validateCoupon);
router.get('/payments', paymentCtrl.listPayments);
router.get('/payments/:id', paymentCtrl.getPayment);

// Help & Support: Send Feedback, Raise Request (ticket with replies)
router.post('/feedback', validate(ev.feedbackSchema), supportCtrl.sendFeedback);
router.get('/support-requests', supportCtrl.listRequests);
router.post('/support-requests', validate(ev.requestSchema), supportCtrl.createRequest);
router.get('/support-requests/:id', supportCtrl.getRequest);
router.post('/support-requests/:id/reply', validate(ev.replySchema), supportCtrl.replyRequest);

// Refer & Earn
router.get('/referral', referralCtrl.referral);
router.post('/referral/apply', validate(ev.referralApplySchema), referralCtrl.applyReferral);

module.exports = router;
