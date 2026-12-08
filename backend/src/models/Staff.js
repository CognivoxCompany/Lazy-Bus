const mongoose = require('mongoose');
const { STAFF_KINDS, STAFF_STATUS } = require('../utils/constants');

/** Bus crew: drivers and conductors. Belongs to an operator, optionally assigned to one of its buses. */
const staffSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: STAFF_KINDS, required: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    phoneKey: { type: String, required: true, select: false }, // digits only, for uniqueness
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator', required: true, index: true },
    bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', default: null, index: true },
    // Driver only
    licenseNo: { type: String, trim: true, uppercase: true, maxlength: 20 },
    licenseExpiry: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    // Conductor only
    badgeNo: { type: String, trim: true, uppercase: true, maxlength: 20 },
    experienceYears: { type: Number, min: 0, max: 50, default: 0 },
    address: { type: String, trim: true, maxlength: 300, default: '' },
    emergencyContact: { type: String, trim: true, maxlength: 100, default: '' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: STAFF_STATUS, default: 'active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

staffSchema.pre('validate', function normalise(next) {
  if (this.phone) this.phoneKey = this.phone.replace(/\D/g, '').slice(-10);
  if (this.licenseNo) this.licenseNo = this.licenseNo.replace(/[\s-]+/g, '');
  if (this.badgeNo) this.badgeNo = this.badgeNo.replace(/\s+/g, '');
  next();
});

const present = (f) => ({ partialFilterExpression: { [f]: { $type: 'string' } } });
staffSchema.index({ kind: 1, phoneKey: 1 }, { unique: true });
staffSchema.index({ licenseNo: 1 }, { unique: true, ...present('licenseNo') });
staffSchema.index({ badgeNo: 1 }, { unique: true, ...present('badgeNo') });
staffSchema.index({ kind: 1, status: 1 });

module.exports = mongoose.models.Staff || mongoose.model('Staff', staffSchema);
