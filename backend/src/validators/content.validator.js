const r = require('../utils/rules');

const dateOrNull = (label) => r.rule((v) => (v === null || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? null : `${label} must be YYYY-MM-DD.`));

const bannerRules = {
  title: r.text('Title', 100, { min: 3 }),
  subtitle: r.optional(r.text('Subtitle', 200, { min: 0 })),
  placement: r.optional(r.oneOf('Placement', ['home_hero', 'offers', 'search_results'])),
  ctaLabel: r.optional(r.text('Button text', 30, { min: 0 })),
  ctaLink: r.optional(r.text('Button link', 300, { min: 0 })),
  couponCode: r.optional(r.text('Coupon code', 20, { min: 0, pattern: /^[A-Za-z0-9]*$/, msg: 'Coupon code can only have letters and numbers.' })),
  order: r.optional(r.number('Order', 0, 999, { integer: true })),
  startDate: r.optional(dateOrNull('Start date')),
  endDate: r.optional(dateOrNull('End date')),
  status: r.optional(r.oneOf('Status', ['active', 'inactive'])),
};
const faqRules = {
  question: r.text('Question', 200, { min: 5 }),
  answer: r.text('Answer', 2000, { min: 5 }),
  category: r.optional(r.oneOf('Category', ['booking', 'payment', 'cancellation', 'travel', 'account', 'general'])),
  order: r.optional(r.number('Order', 0, 999, { integer: true })),
  status: r.optional(r.oneOf('Status', ['active', 'inactive'])),
};

module.exports = {
  banner: { create: r.schema(bannerRules), update: r.schema(bannerRules, { partial: true }) },
  faq: { create: r.schema(faqRules), update: r.schema(faqRules, { partial: true }) },
  pageSchema: r.schema({
    title: r.optional(r.text('Title', 120, { min: 2 })),
    body: r.optional(r.text('Text', 60000, { min: 0 })),
    status: r.optional(r.oneOf('Status', ['published', 'draft'])),
    updatedAt: r.optional(r.rule((v) => (v === null || (typeof v === 'string' && !Number.isNaN(Date.parse(v))) ? null : 'updatedAt is invalid.'))),
  }),
};
