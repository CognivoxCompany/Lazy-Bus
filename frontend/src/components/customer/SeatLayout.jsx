import React from 'react';

function seatClass(s, selected) {
  if (selected.includes(s.seatNo)) return 'selected';
  if (s.status === 'booked') return s.ladies ? 'ladies' : 'booked';
  if (s.status === 'held') return 'held';
  if (s.status === 'mine') return 'selected';
  return 'available';
}

function DeckGrid({ deck, selected, onToggle }) {
  const byPos = new Map(deck.seats.map((s) => [`${s.row}-${s.col}`, s]));
  const rows = Array.from({ length: deck.rows }, (_, i) => i + 1);
  const cols = Array.from({ length: deck.cols }, (_, i) => i + 1);

  return (
    <div className="deck-box">
      <div className="deck-head">
        <span>{deck.name === 'upper' ? 'Upper Deck' : 'Lower Deck'}</span>
        {deck.name === 'lower' && <span className="driver-tag">Driver 🛞</span>}
      </div>

      <div className="deck-rows">
        {rows.map((r) => (
          <div key={r} className="deck-row">
            {cols.map((c) => {
              const s = byPos.get(`${r}-${c}`);
              const cls = s ? seatClass(s, selected) : '';
              const disabled = !s || s.status === 'booked' || s.status === 'held';
              return (
                <React.Fragment key={c}>
                  {s ? (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onToggle(s.seatNo)}
                      className={`seat-btn ${s.kind} ${cls}`}
                      title={`Seat ${s.seatNo} • ₹${s.price}${s.ladies ? ' (Ladies)' : ''} • ${selected.includes(s.seatNo) ? 'Selected' : s.status}`}
                    >
                      <span>{s.seatNo}</span>
                    </button>
                  ) : (
                    <div className="seat-spacer" />
                  )}
                  {c === deck.aisleAfter && <div className="seat-aisle" aria-hidden="true" />}
                </React.Fragment>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SeatLayout({ decks = [], selected = [], onToggle }) {
  return (
    <div className="seat-layout-wrap">
      <div className="seat-legend">
        <span><i className="dot available" /> Available</span>
        <span><i className="dot selected" /> Selected</span>
        <span><i className="dot booked" /> Booked</span>
        <span><i className="dot ladies" /> Ladies</span>
        <span><i className="dot held" /> Held by another</span>
      </div>
      <div className="decks-grid">
        {decks.map((d) => (
          <DeckGrid key={d.name} deck={d} selected={selected} onToggle={onToggle} />
        ))}
      </div>
    </div>
  );
}
