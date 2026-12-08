const r = require('../utils/rules');

const seatNo = (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{1,10}$/.test(v.trim()) ? null : 'Seat number is invalid.');

module.exports = {
  holdSeatsSchema: r.schema({
    scheduleId: r.objectId('Schedule'),
    travelDate: r.isoDate('Travel date'),
    seats: r.list('Seats', seatNo, { min: 1, max: 10 }),
  }),
};
