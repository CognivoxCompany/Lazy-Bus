/**
 * Same bus, two trips at once. A schedule keeps its bus busy from departure until it
 * reaches the last stop, on each of its weekdays. Times wrap round the week, so a
 * Saturday-night trip that ends on Sunday still meets a Sunday-morning one.
 */
const DAY = 1440;
const WEEK = 7 * DAY;

const toMin = (t) => {
  const [h, m] = String(t || '00:00').split(':').map(Number);
  return h * 60 + m;
};

/** One busy window per weekday: { day, start, end } in minutes from Sunday 00:00. */
function runs(s, duration) {
  const dep = toMin(s.departureTime);
  const len = Math.max(Number(duration) || 0, 1);
  return [...new Set(s.days || [])].map((d) => ({ day: d, start: d * DAY + dep, end: d * DAY + dep + len }));
}

const meet = (a, b) => [-WEEK, 0, WEEK].some((k) => a.start < b.end + k && b.start + k < a.end);

/** Validity dates (YYYY-MM-DD, either may be missing) share at least one day. */
const datesMeet = (a, b) =>
  (a.validFrom || '0000-00-00') <= (b.validTo || '9999-99-99') && (b.validFrom || '0000-00-00') <= (a.validTo || '9999-99-99');

/** Weekdays of `a` whose trip runs into a trip of `b` (sorted, unique). */
function clashDays(a, aDuration, b, bDuration) {
  if (!datesMeet(a, b)) return [];
  const rb = runs(b, bDuration);
  return runs(a, aDuration).filter((x) => rb.some((y) => meet(x, y))).map((x) => x.day).sort();
}

/**
 * The schedule clashes with itself: a trip is still on the road when the same bus
 * should start the next one (e.g. a daily 25-hour route needs more than one bus).
 */
function selfClash(s, duration) {
  const r = runs(s, duration);
  if (Number(duration) >= WEEK) return r.length > 0;
  return r.some((x, i) => r.some((y, j) => i !== j && meet(x, y)));
}

module.exports = { clashDays, selfClash, toMin };
