/*
 * `departureAt` = the bus leaves its first stop. `boardAt` = it leaves the customer's own boarding stop
 * (Darbhanga 2:20 PM on a bus that left Purnia at 7:30 AM). Bookings made before `boardAt` existed only have departureAt.
 * The refund policy still counts its hours from departureAt.
 */

/** When the bus leaves the customer's stop. */
const leavesAt = (b) => new Date(b.boardAt || b.departureAt);
const hasLeft = (b, now = new Date()) => leavesAt(b) <= now;

/** Mongo filters for the same rule (departureAt is never later than boardAt). */
const leftFilter = (now = new Date()) => ({ departureAt: { $lte: now }, boardAt: { $not: { $gt: now } } });
const aheadFilter = (now = new Date()) => ({ $nor: [leftFilter(now)] });
/** The same time inside an aggregation. */
const LEAVES_AT = { $ifNull: ['$boardAt', '$departureAt'] };

module.exports = { leavesAt, hasLeft, leftFilter, aheadFilter, LEAVES_AT };
