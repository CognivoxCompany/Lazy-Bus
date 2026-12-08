import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function FaqList({ items }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="site-card">
      {items.map((f) => (
        <div className="faq-item" key={f._id}>
          <button type="button" aria-expanded={open === f._id} onClick={() => setOpen(open === f._id ? null : f._id)}>
            <span>{f.question}</span>
            <ChevronDown size={18} style={{ flexShrink: 0, transform: open === f._id ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
          </button>
          {open === f._id && <div className="answer">{f.answer}</div>}
        </div>
      ))}
    </div>
  );
}
