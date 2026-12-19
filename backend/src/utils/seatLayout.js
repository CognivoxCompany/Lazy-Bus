/**
 * Where each seat sits in the bus, worked out from the bus type and its seat labels (no extra admin setup):
 * - Sleeper buses: two decks (lower / upper) of 2+1 berths.
 * - Seater + Sleeper buses: lower deck of 2+2 seats ("1", "2", …), upper deck of 2+1 berths ("U1", "U2", …).
 * - Premium: one deck of 2+1 seats.
 * - Seater / semi-sleeper: one deck of 2+2 seats.
 * Seats are placed in label order, row by row, front to back. `col` counts from the left, the aisle sits after `aisleAfter`.
 */

const isMixedType = (type) => /Seater \+ Sleeper/i.test(type || '');
const isSleeperType = (type) => !isMixedType(type) && /(^|\s)Sleeper$/i.test(type || '') && !/Semi/i.test(type || '');
// Berth labels of a Seater + Sleeper bus start with "U" (upper deck).
const isBerthLabel = (seatNo) => /^U\d+$/i.test(String(seatNo || ''));

/** Default labels: "1".."n", or for Seater + Sleeper "1".."seats" then "U1".."Uberths". */
function defaultLabels(bus) {
  const total = bus.totalSeats || 0;
  if (!isMixedType(bus.type)) return Array.from({ length: total }, (_, i) => String(i + 1));
  const berths = Math.min(bus.sleeperSeats || 0, total);
  return [
    ...Array.from({ length: total - berths }, (_, i) => String(i + 1)),
    ...Array.from({ length: berths }, (_, i) => `U${i + 1}`),
  ];
}

function deck(name, labels, cols, aisleAfter, kind) {
  const seats = labels.map((seatNo, k) => ({ seatNo, deck: name, row: Math.floor(k / cols) + 1, col: (k % cols) + 1, kind }));
  return seats.length ? { name, rows: Math.ceil(seats.length / cols), cols, aisleAfter, kind, seats } : null;
}

function layoutFor(bus) {
  const labels = bus.seatNumbers?.length ? bus.seatNumbers : defaultLabels(bus);
  if (isMixedType(bus.type)) {
    const decks = [
      deck('lower', labels.filter((l) => !isBerthLabel(l)), 4, 2, 'seater'),
      deck('upper', labels.filter(isBerthLabel), 3, 1, 'sleeper'),
    ].filter(Boolean);
    return { kind: 'mixed', decks };
  }
  const sleeper = isSleeperType(bus.type);
  const cols = sleeper || /Premium/.test(bus.type) ? 3 : 4;
  const aisleAfter = sleeper ? 1 : 2; // sleeper: 1 | 2   premium: 2 | 1   seater: 2 | 2
  const kind = sleeper ? 'sleeper' : 'seater';
  const sizes = sleeper ? [Math.ceil(labels.length / 2), Math.floor(labels.length / 2)] : [labels.length];
  const names = sleeper ? ['lower', 'upper'] : ['lower'];
  const decks = [];
  let i = 0;
  names.forEach((name, d) => {
    const dk = deck(name, labels.slice(i, i + sizes[d]), cols, aisleAfter, kind);
    i += sizes[d];
    if (dk) decks.push(dk);
  });
  return { kind, decks };
}

/**
 * The seat right next to `seatNo` on the same side of the aisle (same deck and row), or null for a single seat.
 * Used by the Ladies seat rule: a man may not take the seat beside a woman from another booking.
 */
function neighbourOf(bus, seatNo) {
  for (const d of layoutFor(bus).decks) {
    const me = d.seats.find((x) => x.seatNo === seatNo);
    if (!me) continue;
    const left = me.col <= d.aisleAfter;
    const side = d.seats.filter((x) => x.row === me.row && x.seatNo !== seatNo && (x.col <= d.aisleAfter) === left && Math.abs(x.col - me.col) === 1);
    return side.length === 1 ? side[0].seatNo : null;
  }
  return null;
}

module.exports = { layoutFor, defaultLabels, isMixedType, isSleeperType, isBerthLabel, neighbourOf };
