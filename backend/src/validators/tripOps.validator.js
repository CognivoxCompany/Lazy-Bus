const r = require('../utils/rules');

const seatNo = (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{1,10}$/.test(v) ? null : 'seat labels may use letters, digits and - (max 10).');
const idOrNull = (label) => r.optional(r.rule((v) => (v === null || v === '' || (typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v)) ? null : `${label} is invalid.`)));

module.exports = {
  cancelSchema: r.schema({ reason: r.text('Reason', 300, { min: 3 }) }),
  delaySchema: r.schema({ minutes: r.number('Delay (minutes)', 0, 1440, { integer: true }), note: r.optional(r.text('Note', 300, { min: 0 })) }),
  blockSchema: r.schema({
    seats: r.list('Seats', seatNo, { min: 1, max: 60, unique: true }),
    note: r.optional(r.text('Note', 200, { min: 0 })),
    boardingPoint: r.optional(r.text('Boarding point', 120, { min: 0 })),
    droppingPoint: r.optional(r.text('Dropping point', 120, { min: 0 })),
  }),
  crewSchema: r.schema({ driver: idOrNull('Driver'), conductor: idOrNull('Conductor') }),
  boardingSchema: r.schema({
    booking: r.objectId('Booking'),
    seatNo: r.rule(seatNo),
    status: r.rule((v) => (v === null || v === 'boarded' || v === 'no_show' ? null : 'status must be boarded, no_show or null.')),
  }),
};
