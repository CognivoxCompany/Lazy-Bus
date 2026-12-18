module.exports = {
  ROLES: Object.freeze({ CUSTOMER: 'customer', ADMIN: 'admin' }),
  USER_STATUS: Object.freeze({ ACTIVE: 'active', BLOCKED: 'blocked', DELETED: 'deleted' }), // deleted = customer closed the account
  AUTH_PROVIDERS: Object.freeze({ PHONE: 'phone', EMAIL: 'email', GOOGLE: 'google' }),

  OPERATOR_STATUS: Object.freeze(['active', 'pending', 'suspended']),
  BUS_STATUS: Object.freeze(['active', 'maintenance', 'inactive']),
  BUS_TYPES: Object.freeze(['AC Seater', 'AC Sleeper', 'Non-AC Seater', 'Non-AC Sleeper', 'AC Semi Sleeper', 'AC Premium', 'AC Seater + Sleeper', 'Non-AC Seater + Sleeper']),
  AMENITIES: Object.freeze([
    'AC', 'Wi-Fi', 'Charging Port', 'Sleeper Berth', 'Pillow', 'Blanket', 'TV / Entertainment',
    'Water Bottle', 'Restroom', 'Snacks / Meal', 'Reading Light', 'GPS', 'CCTV', 'Emergency Exit',
  ]),
  ROUTE_STATUS: Object.freeze(['active', 'inactive']),
  STOP_TYPES: Object.freeze(['boarding', 'dropping', 'both']),
  STAFF_KINDS: Object.freeze(['driver', 'conductor']),
  STAFF_STATUS: Object.freeze(['active', 'on_leave', 'inactive']),
  COUPON_CATEGORIES: Object.freeze(['general', 'new_user', 'festival', 'seasonal', 'payment', 'route']),
  FARE_RULE_CATEGORIES: Object.freeze(['weekend', 'festival', 'seasonal', 'route', 'discount', 'other']),
  SCHEDULE_STATUS: Object.freeze(['active', 'inactive']),
  BOOKING_STATUS: Object.freeze(['confirmed', 'cancelled']),
  PAYMENT_STATUS: Object.freeze(['paid', 'refunded', 'partially_refunded']),
  PAYMENT_METHODS: Object.freeze(['cash', 'upi', 'card', 'netbanking', 'wallet']),
  BOOKING_CHANNELS: Object.freeze(['online', 'counter', 'agent']),
  GENDERS: Object.freeze(['male', 'female', 'other']),
  TIMEZONE: 'Asia/Kolkata',
};
