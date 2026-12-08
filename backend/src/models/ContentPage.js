const mongoose = require('mongoose');

/** Fixed legal / info pages. Body is plain text (customer site shows it as text, never as HTML). */
const PAGES = {
  terms: 'Terms & Conditions',
  privacy: 'Privacy Policy',
  'cancellation-policy': 'Cancellation & Refund Policy',
  about: 'About Us',
  contact: 'Contact Us',
};

const contentPageSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, enum: Object.keys(PAGES) },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, trim: true, maxlength: 60000, default: '' },
    status: { type: String, enum: ['published', 'draft'], default: 'draft' },
    version: { type: Number, default: 0 }, // +1 on every published change
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);
contentPageSchema.index({ slug: 1 }, { unique: true });
contentPageSchema.statics.PAGES = PAGES;

module.exports = mongoose.models.ContentPage || mongoose.model('ContentPage', contentPageSchema);
