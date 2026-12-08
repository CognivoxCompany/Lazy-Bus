const env = require('./env');

/** Razorpay is used only when both keys are set (backend/.env or the host's environment). */
const razorpayConfigured = () => Boolean(env.razorpay.keyId && env.razorpay.keySecret);

module.exports = { razorpayConfigured };
