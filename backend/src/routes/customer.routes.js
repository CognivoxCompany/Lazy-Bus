const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');
const authCtrl = require('../controllers/customer/auth.controller');
const profileCtrl = require('../controllers/admin/profile.controller');
const pv = require('../validators/profile.validator');
const busCtrl = require('../controllers/customer/bus.controller');
const tv = require('../validators/trip.validator');
const bookingCtrl = require('../controllers/customer/booking.controller');

const router = express.Router();

router.use(protect, authorize('customer'));
router.get('/dashboard-access', authCtrl.dashboardAccess);

// Own profile (same rules as the admin profile: name only here; photo/email/phone come later)
router.get('/profile', profileCtrl.getProfile);
router.patch('/profile', validate(pv.updateProfileSchema), profileCtrl.updateProfile);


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
router.post('/bookings/:id/cancel', validate(tv.cancelSchema), bookingCtrl.cancelBooking);

module.exports = router;
