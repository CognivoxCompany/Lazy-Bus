const mongoose = require('mongoose');

/** A promo / hero banner shown on the customer website and app. Empty dates = always. */
const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    subtitle: { type: String, trim: true, maxlength: 200, default: '' },
    placement: { type: String, enum: ['home_hero', 'offers', 'search_results'], default: 'home_hero' },
    ctaLabel: { type: String, trim: true, maxlength: 30, default: '' },
    ctaLink: { type: String, trim: true, maxlength: 300, default: '' }, // "/offers" or https://...
    couponCode: { type: String, trim: true, uppercase: true, maxlength: 20, default: '' },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '', select: false },
    order: { type: Number, min: 0, max: 999, default: 10 },
    startDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    endDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);
bannerSchema.index({ placement: 1, status: 1, order: 1 });

module.exports = mongoose.models.Banner || mongoose.model('Banner', bannerSchema);
