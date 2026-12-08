const express = require('express');
const ctrl = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { authLimiter, otpSendLimiter, otpVerifyLimiter } = require('../middlewares/rateLimit.middleware');
const v = require('../validators/auth.validator');

const router = express.Router();

router.post('/firebase', authLimiter, validate(v.firebaseLoginSchema), ctrl.firebaseLogin);
router.post('/email-otp/send', otpSendLimiter, validate(v.sendEmailOtpSchema), v.normalizeEmail, ctrl.sendEmailOtp);
router.post('/email-otp/verify', otpVerifyLimiter, validate(v.verifyEmailOtpSchema), v.normalizeEmail, ctrl.verifyEmailOtp);
router.get('/me', protect, ctrl.me);
router.post('/logout', protect, ctrl.logout);

module.exports = router;
