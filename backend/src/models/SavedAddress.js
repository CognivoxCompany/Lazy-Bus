const mongoose = require('mongoose');

/** Customer app "Saved Addresses": places the customer usually boards from or gets off at. */
const savedAddressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    label: { type: String, enum: ['home', 'work', 'other'], default: 'home' },
    name: { type: String, trim: true, maxlength: 60, default: '' }, // own name for "other", e.g. "Hostel"
    line1: { type: String, required: true, trim: true, maxlength: 200 },
    landmark: { type: String, trim: true, maxlength: 120, default: '' },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100, default: '' },
    pincode: { type: String, trim: true, maxlength: 6, default: '' },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false }
);

savedAddressSchema.index({ user: 1, createdAt: 1 });

savedAddressSchema.statics.LIMIT = 10;

module.exports = mongoose.models.SavedAddress || mongoose.model('SavedAddress', savedAddressSchema);
