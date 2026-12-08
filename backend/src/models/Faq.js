const mongoose = require('mongoose');

const FAQ_CATEGORIES = ['booking', 'payment', 'cancellation', 'travel', 'account', 'general'];

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 200 },
    answer: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: FAQ_CATEGORIES, default: 'general' },
    order: { type: Number, min: 0, max: 999, default: 10 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);
faqSchema.index({ status: 1, category: 1, order: 1 });
faqSchema.statics.CATEGORIES = FAQ_CATEGORIES;

module.exports = mongoose.models.Faq || mongoose.model('Faq', faqSchema);
