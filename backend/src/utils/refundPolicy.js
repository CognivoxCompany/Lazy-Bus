/**
 * Cancellation refund policy.
 * - With refund slabs (admin → Settings): the slab with the most hours that is still ahead decides the %,
 *   e.g. [{hours: 24, percent: 90}, {hours: 12, percent: 75}, {hours: 4, percent: 50}] →
 *   24 h+ before departure 90 %, 12–24 h 75 %, 4–12 h 50 %, under 4 h nothing.
 * - Without slabs: 100 % up to `cancellationCutoffHours` before departure, then nothing (the old rule).
 * The % applies to what was paid minus the convenience fee (that fee is never refunded by policy).
 */
const slabsOf = (settings) => (settings.refundSlabs || [])
  .filter((s) => s && s.percent > 0)
  .map((s) => ({ hours: Number(s.hours), percent: Number(s.percent) }))
  .sort((a, b) => b.hours - a.hours);

/** Refund % if cancelled at `now`. */
function refundPercent(settings, departureAt, now = new Date()) {
  const hoursLeft = (new Date(departureAt).getTime() - now.getTime()) / 3600000;
  if (hoursLeft <= 0) return 0;
  const slabs = slabsOf(settings);
  if (!slabs.length) return hoursLeft >= (settings.cancellationCutoffHours || 0) ? 100 : 0;
  return slabs.find((s) => hoursLeft >= s.hours)?.percent || 0;
}

/** Last moment a cancellation still gets money back (the app hides "Cancel" after it). */
function cutoffAt(settings, departureAt) {
  const slabs = slabsOf(settings);
  const hours = slabs.length ? slabs[slabs.length - 1].hours : settings.cancellationCutoffHours || 0;
  return new Date(new Date(departureAt).getTime() - hours * 3600 * 1000);
}

/** Policy refund in ₹ on `base` (= paid − already refunded − convenience fee). */
const policyAmount = (base, percent) => Math.round(Math.max(0, base) * percent) / 100;

/** Short text for tickets / app: "24h+ before: 90% • 12h+: 75% • 4h+: 50%". */
function describePolicy(settings) {
  const slabs = slabsOf(settings);
  if (!slabs.length) return `Full refund (except convenience fee) up to ${settings.cancellationCutoffHours} hours before departure.`;
  return `Refund (except convenience fee): ${slabs.map((s) => `${s.hours}h+ before departure ${s.percent}%`).join(', ')}; later no refund.`;
}

module.exports = { refundPercent, cutoffAt, policyAmount, describePolicy, slabsOf };
