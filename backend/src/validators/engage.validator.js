const r = require('../utils/rules');
const Feedback = require('../models/Feedback');
const Rating = require('../models/Rating');

/* Part E: feedback & support requests, trip ratings, referral. */

module.exports = {
  feedbackSchema: r.schema({
    message: r.text('Feedback', 2000, { min: 5 }),
    appRating: r.optional(r.number('App rating', 1, 5, { integer: true })),
    category: r.optional(r.oneOf('Category', Feedback.CATEGORIES)),
  }),
  requestSchema: r.schema({
    category: r.oneOf('Category', Feedback.CATEGORIES),
    subject: r.text('Subject', 120, { min: 5 }),
    // Live Chat in the app opens a request with the customer's first message, which can be short ("hi").
    message: r.text('Message', 2000, { min: 2 }),
    bookingId: r.optional(r.objectId('Booking')),
  }),
  replySchema: r.schema({ message: r.text('Message', 2000, { min: 2 }) }),
  adminReplySchema: r.schema({
    message: r.text('Message', 2000, { min: 2 }),
    status: r.optional(r.oneOf('Status', Feedback.STATUSES)),
  }),
  statusSchema: r.schema({ status: r.oneOf('Status', Feedback.STATUSES) }),
  rateSchema: r.schema({
    rating: r.number('Rating', 1, 5, { integer: true }),
    comment: r.optional(r.text('Review', 500, { min: 0 })),
    tags: r.optional(r.list('Tags', (v) => (Rating.TAGS.includes(v) ? null : `must be one of: ${Rating.TAGS.join(', ')}.`), { max: 6 })),
  }),
  ratingStatusSchema: r.schema({ status: r.oneOf('Status', ['published', 'hidden']) }),
  referralApplySchema: r.schema({
    code: r.text('Referral code', 20, { min: 4, pattern: /^[A-Za-z0-9]+$/, msg: 'Referral code can only have letters and numbers.' }),
  }),
};
