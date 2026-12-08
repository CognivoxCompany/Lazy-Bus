import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pager({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid #e2e8f0', fontSize: 12.5, color: '#64748b' }}>
      <span>{from}–{to} of {total}</span>
      <div style={{ display: 'flex', gap: 6 }}>
        <button className="page-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={14} /></button>
        <span style={{ alignSelf: 'center' }}>Page {page} / {pages}</span>
        <button className="page-btn" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={14} /></button>
      </div>
    </div>
  );
}

export function ErrorBox({ children }) {
  if (!children) return null;
  return (
    <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 14 }}>
      {children}
    </div>
  );
}

export function EmptyRow({ colSpan, loading, children }) {
  return (
    <tr>
      <td colSpan={colSpan} style={{ textAlign: 'center', color: '#94a3b8', padding: 28 }}>
        {loading ? 'Loading…' : children}
      </td>
    </tr>
  );
}

export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
