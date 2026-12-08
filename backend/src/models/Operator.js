const mongoose = require('mongoose');
const { OPERATOR_STATUS } = require('../utils/constants');

const operatorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    nameKey: { type: String, required: true, select: false }, // lower-case name for uniqueness
    ownerName: { type: String, trim: true, maxlength: 100, default: '' },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    city: { type: String, trim: true, maxlength: 80, default: '' },
    address: { type: String, trim: true, maxlength: 300, default: '' },
    gstin: { type: String, trim: true, uppercase: true, maxlength: 15, default: '' },
    status: { type: String, enum: OPERATOR_STATUS, default: 'active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false }
);

operatorSchema.pre('validate', function setKey(next) {
  if (this.name) this.nameKey = this.name.trim().toLowerCase();
  next();
});
operatorSchema.index({ nameKey: 1 }, { unique: true });
operatorSchema.index({ status: 1 });

module.exports = mongoose.models.Operator || mongoose.model('Operator', operatorSchema);
