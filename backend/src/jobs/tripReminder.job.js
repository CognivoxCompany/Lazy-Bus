const Booking = require('../models/Booking');
const Route = require('../models/Route');
const TripDay = require('../models/TripDay');
const { findByStops, stopsOf, leaveMin } = require('../utils/segment');
const { customerAlerts } = require('../services/notification.service');

/**
 * Reminder ~2 hours before the customer's own boarding time ("Your bus leaves at 9:30 PM from Khutauna").
 * Runs every few minutes from server.js; each booking is reminded once (reminderSentAt).
 */
const LEAD_MIN = 120;
const clock12 = (d) => d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });

async function sendTripReminders(now = new Date()) {
  // The bus leaves its first stop at departureAt; a later boarding stop can be up to 3 days after that.
  const bookings = await Booking.find({
    status: 'confirmed', user: { $ne: null }, reminderSentAt: null,
    departureAt: { $gte: new Date(now.getTime() - 72 * 3600000), $lte: new Date(now.getTime() + (LEAD_MIN + 15) * 60000) },
  }).lean();
  if (!bookings.length) return 0;
  const routes = new Map((await Route.find({ _id: { $in: [...new Set(bookings.map((b) => String(b.route)))] } }).lean()).map((r) => [String(r._id), r]));
  let sent = 0;
  for (const b of bookings) {
    const route = routes.get(String(b.route));
    let offset = 0;
    if (route) {
      try {
        const { i } = findByStops(route, b.boardingPoint, b.droppingPoint);
        offset = leaveMin(stopsOf(route)[i]);
      } catch { /* stop renamed: use the bus departure */ }
    }
    const day = await TripDay.findOne({ schedule: b.schedule, travelDate: b.travelDate }).select('delayMinutes cancelled').lean();
    if (day?.cancelled) continue;
    const boardAt = new Date(new Date(b.departureAt).getTime() + (offset + (day?.delayMinutes || 0)) * 60000);
    const left = (boardAt.getTime() - now.getTime()) / 60000;
    if (left > LEAD_MIN || left <= 0) continue;
    const mark = await Booking.updateOne({ _id: b._id, reminderSentAt: null }, { $set: { reminderSentAt: now } });
    if (!mark.modifiedCount) continue;
    await customerAlerts.reminder(b, clock12(boardAt), b.boardingPoint || b.trip?.fromCity);
    sent++;
  }
  return sent;
}

module.exports = { sendTripReminders };
