const r = require('../utils/rules');
const { GENDERS } = require('../utils/constants');
const pv = require('./profile.validator');

/* Customer app account screens: Personal Information, Preferences, Saved Passengers / Addresses, Notifications. */

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
const blankOr = (rule) => Object.assign(r.rule((v) => (v === '' ? null : rule.check(v))), { label: rule.label });

const profileSchema = {
  firstName: pv.updateProfileSchema.firstName,
  lastName: pv.updateProfileSchema.lastName,
  ...r.schema({
    contactPhone: blankOr(r.text('Mobile number', 20, { pattern: r.PHONE_RE, msg: 'Enter a valid mobile number.' })),
    gender: blankOr(r.oneOf('Gender', GENDERS)),
    dateOfBirth: blankOr(r.isoDate('Date of birth')),
  }, { partial: true }),
};
// PATCH: first name stays required only when sent.
profileSchema.firstName = (v) => (v === undefined ? null : pv.updateProfileSchema.firstName(v));

const notificationPrefs = Object.assign(r.rule(r.objectOf({
  push: r.optional(r.bool('Push notifications')),
  email: r.optional(r.bool('Email notifications')),
  sms: r.optional(r.bool('SMS notifications')),
})), { label: 'Notifications' });

const preferencesSchema = r.schema({
  language: r.oneOf('Language', ['en', 'hi']),
  theme: r.oneOf('Theme', ['light', 'dark', 'system']),
  fontSize: r.oneOf('Font size', ['small', 'medium', 'large']),
  notifications: notificationPrefs,
}, { partial: true });

const passengerRules = {
  name: r.text('Passenger name', 80, { min: 2, pattern: NAME_RE, msg: 'Passenger name can only contain letters, spaces, dots, hyphens and apostrophes.' }),
  age: r.number('Age', 1, 120, { integer: true }),
  gender: r.oneOf('Gender', GENDERS),
  isSelf: r.optional(r.bool('This is me')),
};

const addressRules = {
  label: r.optional(r.oneOf('Label', ['home', 'work', 'other'])),
  name: r.optional(r.text('Address name', 60, { min: 0 })),
  line1: r.text('Address', 200, { min: 3 }),
  landmark: r.optional(r.text('Landmark', 120, { min: 0 })),
  city: r.text('City', 100, { min: 2 }),
  state: r.optional(r.text('State', 100, { min: 0 })),
  pincode: r.optional(r.text('PIN code', 6, { min: 0, pattern: /^[1-9]\d{5}$/, msg: 'PIN code must be 6 digits.' })),
  isDefault: r.optional(r.bool('Default address')),
};

const markReadSchema = r.schema({
  ids: r.optional(r.list('Notifications', (v) => r.objectId('Notification').check(v), { max: 100 })),
  all: r.optional(r.bool('All')),
});

const pushTokenSchema = r.schema({
  token: r.text('Device token', 4096),
  platform: r.optional(r.oneOf('Platform', ['android', 'ios', 'web'])),
});
const pushTokenRemoveSchema = r.schema({ token: r.text('Device token', 4096) });

module.exports = {
  pushTokenSchema,
  pushTokenRemoveSchema,
  profileSchema,
  preferencesSchema,
  passengerCreateSchema: r.schema(passengerRules),
  passengerUpdateSchema: r.schema(passengerRules, { partial: true }),
  addressCreateSchema: r.schema(addressRules),
  addressUpdateSchema: r.schema(addressRules, { partial: true }),
  markReadSchema,
};
