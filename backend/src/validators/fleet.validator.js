const r = require('../utils/rules');
const C = require('../utils/constants');

const operatorRules = {
  name: r.text('Operator name', 100),
  ownerName: r.optional(r.text('Owner name', 100, { min: 0 })),
  phone: r.optional(r.text('Phone', 20, { min: 0, pattern: r.PHONE_RE, msg: 'Enter a valid phone number.' })),
  email: r.optional(r.text('Email', 254, { min: 0, pattern: r.EMAIL_RE, msg: 'Enter a valid email.' })),
  city: r.optional(r.text('City', 80, { min: 0 })),
  address: r.optional(r.text('Address', 300, { min: 0 })),
  gstin: r.optional(r.text('GSTIN', 15, { min: 0, pattern: /^[0-9]{2}[A-Za-z0-9]{13}$/, msg: 'GSTIN must be 15 characters.' })),
  status: r.optional(r.oneOf('Status', C.OPERATOR_STATUS)),
};

const seatLabel = (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{1,10}$/.test(v) ? null : 'seat labels may use letters, digits and - (max 10).');
const currentYear = new Date().getFullYear();
const busRules = {
  operator: r.objectId('Operator'),
  name: r.text('Bus name', 100),
  regNo: r.text('Registration number', 20, { min: 4, pattern: /^[A-Za-z0-9 -]+$/, msg: 'Registration number may only use letters, digits, spaces and -.' }),
  type: r.oneOf('Bus type', C.BUS_TYPES),
  totalSeats: r.number('Total seats', 1, 60, { integer: true }),
  sleeperSeats: r.optional(r.number('Sleeper berths', 0, 59, { integer: true })),
  seatNumbers: r.optional(r.list('Seat numbers', seatLabel, { max: 60, unique: true })),
  model: r.optional(r.text('Model', 60, { min: 0 })),
  year: r.optional(r.number('Year', 1990, currentYear + 1, { integer: true })),
  color: r.optional(r.text('Color', 40, { min: 0 })),
  amenities: r.optional(r.list('Amenities', (v) => (C.AMENITIES.includes(v) ? null : `unknown amenity "${v}".`), { max: C.AMENITIES.length, unique: true })),
  gpsTracking: r.optional(r.bool('GPS tracking')),
  description: r.optional(r.text('Description', 500, { min: 0 })),
  status: r.optional(r.oneOf('Status', C.BUS_STATUS)),
};

const stopRules = {
  name: r.text('Stop name', 120),
  city: r.optional(r.text('Stop city', 80, { min: 0 })),
  type: r.optional(r.oneOf('Stop type', C.STOP_TYPES)),
  offsetMinutes: r.optional(r.number('Minutes after departure', 0, 4320, { integer: true })),
  haltMinutes: r.optional(r.number('Halt at stop (minutes)', 0, 720, { integer: true })),
  fare: r.optional(r.number('Stop fare', 0, 50000)),
  address: r.optional(r.text('Stop address', 200, { min: 0 })),
  phone: r.optional(r.text('Stop phone', 20, { min: 0, pattern: /^$|^[0-9+ -]{6,20}$/, msg: 'Enter a valid stop phone number.' })),
  mapUrl: r.optional(r.text('Map link', 500, { min: 0, pattern: /^$|^https:\/\/\S+$/, msg: 'Map link must start with https://' })),
};
const routeRules = {
  code: r.text('Route code', 20, { min: 3, pattern: /^[A-Za-z0-9-]+$/, msg: 'Route code may only use letters, digits and - (e.g. DEL-JAI).' }),
  fromCity: r.text('From city', 80),
  toCity: r.text('To city', 80),
  distanceKm: r.number('Distance (km)', 1, 5000),
  durationMinutes: r.number('Duration (minutes)', 10, 4320, { integer: true }),
  departureTime: r.optional(r.time('Departure time')),
  stops: r.optional(r.list('Stops', r.objectOf(stopRules), { max: 40 })),
  status: r.optional(r.oneOf('Status', C.ROUTE_STATUS)),
};

const scheduleRules = {
  route: r.objectId('Route'),
  bus: r.objectId('Bus'),
  departureTime: r.time('Departure time'),
  days: r.list('Days', (v) => (Number.isInteger(v) && v >= 0 && v <= 6 ? null : 'days must be 0 (Sun) to 6 (Sat).'), { min: 1, max: 7, unique: true }),
  baseFare: r.number('Base fare', 1, 50000),
  // Seater + Sleeper buses: fare of one sleeper berth (null clears it).
  sleeperFare: r.optional(r.rule((v) => (v === null || (typeof v === 'number' && v >= 1 && v <= 50000) ? null : 'Sleeper fare must be between 1 and 50000.'))),
  validFrom: r.optional(r.isoDate('Valid from')),
  validTo: r.optional(r.isoDate('Valid to')),
  offDates: r.optional(r.list('Off dates', (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? null : 'off dates must be YYYY-MM-DD.'), { max: 120, unique: true })),
  status: r.optional(r.oneOf('Status', C.SCHEDULE_STATUS)),
};

const staffBase = {
  name: r.text('Name', 80, { min: 2 }),
  phone: r.text('Phone', 20, { pattern: r.PHONE_RE, msg: 'Enter a valid phone number.' }),
  email: r.optional(r.text('Email', 254, { min: 0, pattern: r.EMAIL_RE, msg: 'Enter a valid email.' })),
  operator: r.objectId('Operator'),
  bus: r.optional(r.rule((v) => (v === null || (typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v)) ? null : 'Bus is invalid.'))),
  experienceYears: r.optional(r.number('Experience (years)', 0, 50, { integer: true })),
  address: r.optional(r.text('Address', 300, { min: 0 })),
  emergencyContact: r.optional(r.text('Emergency contact', 100, { min: 0 })),
  notes: r.optional(r.text('Notes', 500, { min: 0 })),
  status: r.optional(r.oneOf('Status', C.STAFF_STATUS)),
};
const driverRules = {
  ...staffBase,
  licenseNo: r.text('Licence number', 20, { min: 6, pattern: /^[A-Za-z0-9 -]+$/, msg: 'Licence number may only use letters, digits, spaces and -.' }),
  licenseExpiry: r.isoDate('Licence expiry'),
};
const conductorRules = {
  ...staffBase,
  badgeNo: r.optional(r.text('Badge number', 20, { min: 0, pattern: /^[A-Za-z0-9 -]*$/, msg: 'Badge number may only use letters, digits, spaces and -.' })),
};

const both = (rules) => ({ create: r.schema(rules), update: r.schema(rules, { partial: true }) });

module.exports = {
  operator: both(operatorRules),
  bus: both(busRules),
  route: both(routeRules),
  schedule: both(scheduleRules),
  driver: both(driverRules),
  conductor: both(conductorRules),
};
