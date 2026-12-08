const r = require('../utils/rules');
const C = require('../utils/constants');

const dateOrNull = (label) => r.rule((v) => (v === null || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? null : `${label} must be YYYY-MM-DD.`));

const couponRules = {
  code: r.text('Coupon code', 20, { min: 3, pattern: /^[A-Za-z0-9]+$/, msg: 'Coupon code: 3–20 letters or numbers, no spaces.' }),
  name: r.text('Offer name', 80, { min: 2 }),
  description: r.optional(r.text('Description', 300, { min: 0 })),
  category: r.optional(r.oneOf('Category', C.COUPON_CATEGORIES)),
  discountType: r.oneOf('Discount type', ['percent', 'flat']),
  discountValue: r.number('Discount', 1, 10000),
  maxDiscount: r.optional(r.number('Max discount', 0, 100000)),
  minBookingAmount: r.optional(r.number('Minimum booking', 0, 1000000)),
  validFrom: r.optional(dateOrNull('Valid from')),
  validTo: r.optional(dateOrNull('Valid to')),
  usageLimit: r.optional(r.number('Total usage limit', 0, 10000000, { integer: true })),
  perUserLimit: r.optional(r.number('Per customer limit', 0, 1000, { integer: true })),
  newUsersOnly: r.optional(r.bool('First-time customers only')),
  routes: r.optional(r.list('Routes', (v) => (typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v) ? null : 'Route is invalid.'), { max: 100, unique: true })),
  paymentMethods: r.optional(r.list('Payment methods', (v) => (C.PAYMENT_METHODS.includes(v) ? null : `unknown payment method "${v}".`), { max: C.PAYMENT_METHODS.length, unique: true })),
  status: r.optional(r.oneOf('Status', ['active', 'inactive'])),
};

module.exports = { coupon: { create: r.schema(couponRules), update: r.schema(couponRules, { partial: true }) } };
