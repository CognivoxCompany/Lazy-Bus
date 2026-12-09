const env = require('../config/env');
const payments = require('../services/payment.service');
const checkout = require('../services/checkout.service');

/*
 * POST /api/payments/razorpay/webhook (Razorpay Dashboard → Webhooks).
 * Body arrives raw (Buffer) so the X-Razorpay-Signature can be checked byte for byte.
 * Any non-2xx answer makes Razorpay retry, so only temporary failures answer 500.
 */
exports.razorpay = async (req, res) => {
  if (!env.razorpay.webhookSecret || !env.razorpay.keySecret) {
    return res.status(503).json({ success: false, message: 'Webhook is not configured.' });
  }
  if (!Buffer.isBuffer(req.body) || !payments.webhookSignatureValid(req.body, req.get('x-razorpay-signature'))) {
    return res.status(400).json({ success: false, message: 'Invalid signature.' });
  }
  let event;
  try {
    event = JSON.parse(req.body.toString('utf8'));
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid JSON.' });
  }
  try {
    const data = await checkout.handleWebhook(event);
    return res.json({ success: true, message: 'OK', data });
  } catch (e) {
    console.error('[razorpay-webhook]', event?.event, e.message);
    return res.status(500).json({ success: false, message: 'Could not process the event. It will be retried.' });
  }
};
