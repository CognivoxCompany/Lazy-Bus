const mongoose = require('mongoose');

const ALERT_TYPES = ['booking_new', 'booking_cancelled', 'booking_rescheduled', 'coupon_limit', 'system'];

/**
 * kind 'alert'     = something happened in the system, shown to admins (bell + Notifications page).
 *                    Removed automatically after 90 days.
 * kind 'broadcast' = an announcement an admin wrote for customers. Kept; the customer app reads them.
 * readBy holds the admins who have read it, so every admin has their own unread count.
 */
const notificationSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['alert', 'broadcast'], required: true },
    type: { type: String, enum: [...ALERT_TYPES, 'announcement', 'offer', 'service_update'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    link: { type: String, trim: true, maxlength: 300, default: '' }, // admin page to open
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    audience: {
      type: { type: String, enum: ['all', 'route'], default: undefined },
      route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', default: undefined },
    },
    recipients: { type: Number, default: 0 }, // customers matched when a broadcast was sent
    readBy: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    expiresAt: { type: Date, default: undefined },
  },
  { timestamps: true, versionKey: false }
);

notificationSchema.index({ kind: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

notificationSchema.statics.ALERT_TYPES = ALERT_TYPES;

module.exports = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
