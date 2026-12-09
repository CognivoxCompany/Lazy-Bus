const crypto = require('crypto');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { razorpayConfigured } = require('../config/payment');

/* Razorpay over its REST API (no SDK). Amounts go to Razorpay in paise. */

const API = 'https://api.razorpay.com/v1';
const auth = () => `Basic ${Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString('base64')}`;
const paise = (rupees) => Math.round(rupees * 100);

async function rp(method, path, body) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: auth(), 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(503, 'Payment gateway is not reachable. Please try again.', 'PAYMENT_UNAVAILABLE');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('[razorpay]', method, path, res.status, json?.error?.description);
    throw new ApiError(502, 'Payment gateway error. Please try again.', 'PAYMENT_GATEWAY');
  }
  return json;
}

function assertConfigured() {
  if (!razorpayConfigured()) throw new ApiError(503, 'Online payment is not available yet. Please try again later.', 'PAYMENT_UNAVAILABLE');
}

/** Creates a Razorpay order for a checkout. Returned to the app to open Razorpay Checkout. */
async function createOrder({ amount, receipt, notes }) {
  assertConfigured();
  return rp('POST', '/orders', { amount: paise(amount), currency: 'INR', receipt, notes });
}

/** Razorpay's checkout signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
function signatureValid(orderId, paymentId, signature) {
  if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature)) return false;
  const expected = crypto.createHmac('sha256', env.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
}

/** Razorpay webhook signature: HMAC_SHA256(raw request body, webhook secret), hex, in X-Razorpay-Signature. */
function webhookSignatureValid(rawBody, signature) {
  if (!env.razorpay.webhookSecret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature)) return false;
  const expected = crypto.createHmac('sha256', env.razorpay.webhookSecret).update(rawBody).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
}

/** Loads the payment from Razorpay and makes sure the money is really captured for this order and amount. */
async function confirmPayment(paymentId, { orderId, amount }) {
  let p = await rp('GET', `/payments/${encodeURIComponent(paymentId)}`);
  if (p.order_id !== orderId) throw ApiError.badRequest('This payment belongs to a different order.');
  if (p.amount !== paise(amount) || p.currency !== 'INR') throw ApiError.badRequest('Paid amount does not match the booking amount.');
  if (p.status === 'authorized') p = await rp('POST', `/payments/${encodeURIComponent(paymentId)}/capture`, { amount: p.amount, currency: 'INR' });
  if (p.status !== 'captured') throw ApiError.badRequest(`Payment is ${p.status}, not completed.`);
  return { id: p.id, method: p.method }; // method: upi | card | netbanking | wallet | emi ...
}

/** Refunds part or all of a captured payment to the customer's original method. Returns the Razorpay refund. */
async function refund(paymentId, amount, notes = {}) {
  assertConfigured();
  return rp('POST', `/payments/${encodeURIComponent(paymentId)}/refund`, { amount: paise(amount), speed: 'normal', notes });
}

module.exports = { razorpayConfigured, createOrder, signatureValid, webhookSignatureValid, confirmPayment, refund, paise };
