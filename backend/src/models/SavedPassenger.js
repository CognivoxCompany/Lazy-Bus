const mongoose = require('mongoose');
const { GENDERS } = require('../utils/constants');

/** Customer app "Saved Passengers": frequent travellers picked on the Passenger Details screen. */
const savedPassengerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    age: { type: Number, required: true, min: 1, max: 120 },
    gender: { type: String, enum: GENDERS, required: true },
    isSelf: { type: Boolean, default: false }, // "Me": listed first, at most one
  },
  { timestamps: true, versionKey: false }
);

savedPassengerSchema.index({ user: 1, createdAt: 1 });

savedPassengerSchema.statics.LIMIT = 20;

module.exports = mongoose.models.SavedPassenger || mongoose.model('SavedPassenger', savedPassengerSchema);
