const { TIMEZONE } = require('./constants');

/** YYYY-MM-DD for "now" (or a given Date) in India time. */
function todayIST(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** Converts an IST date (YYYY-MM-DD) + time (HH:mm) to a UTC Date. IST is fixed UTC+05:30. */
function istToDate(ymd, hhmm = '00:00') {
  return new Date(`${ymd}T${hhmm}:00+05:30`);
}

/** Weekday (0 = Sunday) of an IST calendar date. */
function weekdayOf(ymd) {
  return new Date(`${ymd}T00:00:00Z`).getUTCDay();
}

function addDays(ymd, n) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

module.exports = { todayIST, istToDate, weekdayOf, addDays };
