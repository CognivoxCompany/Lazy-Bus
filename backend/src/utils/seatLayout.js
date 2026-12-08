/**
 * Where each seat sits in the bus, worked out from the bus type and its seat labels (no extra admin setup):
 * - Sleeper buses: two decks (lower / upper) of 2+1 berths.
 * - Premium: one deck of 2+1 seats.
 * - Seater / semi-sleeper: one deck of 2+2 seats.
 * Seats are placed in label order, row by row, front to back. `col` counts from the left, the aisle sits after `aisleAfter`.
 */
function layoutFor(bus) {
  const labels = bus.seatNumbers?.length ? bus.seatNumbers : Array.from({ length: bus.totalSeats || 0 }, (_, i) => String(i + 1));
  const sleeper = /(^|\s)Sleeper$/.test(bus.type) && !/Semi/.test(bus.type);
  const cols = sleeper || /Premium/.test(bus.type) ? 3 : 4;
  const aisleAfter = sleeper ? 1 : 2; // sleeper: 1 | 2   premium: 2 | 1   seater: 2 | 2
  const kind = sleeper ? 'sleeper' : 'seater';

  const deckSizes = sleeper ? [Math.ceil(labels.length / 2), Math.floor(labels.length / 2)] : [labels.length];
  const deckNames = sleeper ? ['lower', 'upper'] : ['lower'];
  const decks = [];
  let i = 0;
  deckNames.forEach((name, d) => {
    const seats = labels.slice(i, i + deckSizes[d]).map((seatNo, k) => ({
      seatNo, deck: name, row: Math.floor(k / cols) + 1, col: (k % cols) + 1, kind,
    }));
    i += deckSizes[d];
    if (seats.length) decks.push({ name, rows: Math.ceil(seats.length / cols), cols, aisleAfter, seats });
  });
  return { kind, decks };
}

module.exports = { layoutFor };
