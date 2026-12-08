const r = require('../utils/rules');

module.exports = {
  markReadSchema: r.schema({
    ids: r.optional(r.list('Notifications', (v) => (typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v) ? null : 'Notification id is invalid.'), { max: 100, unique: true })),
    all: r.optional(r.bool('All')),
  }),
  broadcastSchema: r.schema({
    title: r.text('Title', 120, { min: 3 }),
    message: r.text('Message', 1000, { min: 5 }),
    type: r.optional(r.oneOf('Type', ['announcement', 'offer', 'service_update'])),
    audience: r.optional(r.oneOf('Audience', ['all', 'route'])),
    route: r.optional(r.objectId('Route')),
  }),
};
