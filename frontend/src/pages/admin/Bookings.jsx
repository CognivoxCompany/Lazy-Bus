import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ticket,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Printer,
  Send,
  RefreshCw,
  Wallet,
  ArrowLeft,
  Download,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { DataPagination } from '../../components/common/Table';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

const SEAT_LAYOUT_ROWS = [
  ['A1', 'A2', 'B1', 'B2'],
  ['A3', 'A4', 'B3', 'B4'],
  ['A5', 'A6', 'B5', 'B6'],
  ['A7', 'A8', 'B7', 'B8'],
  ['A9', 'A10', 'B9', 'B10'],
];
const BOOKED_SEATS = ['A4', 'B2', 'B5'];

export default function Bookings({ mode = 'list' }) {
  const navigate = useNavigate();
  const {
    bookings,
    setBookings,
    cancellations,
    setCancellations,
    refunds,
    setRefunds,
    reschedules,
    setReschedules,
    notify,
  } = useAdminData();

  const [activeTab, setActiveTab] = useState('All');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [operatorFilter, setOperatorFilter] = useState('All');
  const [page, setPage] = useState(1);

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [selectedCancel, setSelectedCancel] = useState(null);
  const [selectedRefund, setSelectedRefund] = useState(null);
  const [selectedReschedule, setSelectedReschedule] = useState(null);

  // Add/Edit Booking Form State
  const [formFrom, setFormFrom] = useState('Delhi');
  const [formTo, setFormTo] = useState('Jaipur');
  const [formOperator, setFormOperator] = useState('RS Travels');
  const [formBus, setFormBus] = useState('Volvo AC Seater (2+2)');
  const [formDate, setFormDate] = useState('05 Dec 2026');
  const [formCustomer, setFormCustomer] = useState('Rohan Kumar');
  const [formPhone, setFormPhone] = useState('+91 98765 43210');
  const [selectedSeats, setSelectedSeats] = useState(['A1', 'A2']);
  const [couponCode, setCouponCode] = useState('BUSNEW');
  const [paymentMethod, setPaymentMethod] = useState('Online Payment');

  const operators = useMemo(
    () => ['All', ...Array.from(new Set(bookings.map((b) => b.operator)))],
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        b.id.toLowerCase().includes(q) ||
        b.pnr.toLowerCase().includes(q) ||
        b.customer.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q);
      const matchesTab = activeTab === 'All' || b.status === activeTab;
      const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
      const matchesOp = operatorFilter === 'All' || b.operator === operatorFilter;
      return matchesQ && matchesTab && matchesStatus && matchesOp;
    });
  }, [bookings, query, activeTab, statusFilter, operatorFilter]);

  const toggleSeat = (seat) => {
    if (BOOKED_SEATS.includes(seat)) return;
    setSelectedSeats((prev) =>
      prev.includes(seat) ? prev.filter((s) => s !== seat) : [...prev, seat]
    );
  };

  const handleSaveBooking = () => {
    if (selectedSeats.length === 0) {
      notify('Please select at least 1 seat');
      return;
    }
    const subtotal = selectedSeats.length * 799;
    const discount = couponCode.toUpperCase() === 'BUSNEW' ? 100 : 0;
    const total = subtotal - discount + 30;
    const newId = 'BBK' + Math.floor(298400 + Math.random() * 500);
    const created = {
      id: newId,
      pnr: Math.random().toString(36).substring(2, 8).toUpperCase(),
      customer: formCustomer,
      phone: formPhone,
      email: 'customer@lazybus.in',
      from: formFrom,
      to: formTo,
      boardingPoint: `${formFrom} Central Terminal`,
      droppingPoint: `${formTo} Main Bus Stand`,
      operator: formOperator,
      busName: formBus,
      busNo: 'UP-16-AC-1123',
      seats: selectedSeats,
      passengers: selectedSeats.map((s, idx) => ({
        name: idx === 0 ? formCustomer : `Passenger ${idx + 1}`,
        age: 24 + idx,
        gender: idx === 0 ? 'Male' : 'Female',
        seat: s,
        primary: idx === 0,
      })),
      travelDate: formDate,
      departureTime: '08:00 PM',
      arrivalTime: '01:30 AM',
      duration: '5h 30m',
      bookedOn: 'Just now',
      seatFare: 799,
      discount,
      coupon: couponCode,
      convenienceFee: 30,
      amount: total,
      paymentMethod,
      txId: 'TXN' + Date.now().toString().slice(-8),
      paymentStatus: 'Paid',
      status: 'Confirmed',
      channel: 'Admin Desk',
    };
    setBookings((prev) => [created, ...prev]);
    notify(`Booking ${newId} created successfully!`);
  };

  /* -------------------- ADD / EDIT BOOKING VIEW -------------------- */
  if (mode === 'new') {
    const subtotal = selectedSeats.length * 799;
    const discount = couponCode.toUpperCase() === 'BUSNEW' ? 100 : 0;
    const total = Math.max(0, subtotal - discount + 30);

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Bookings</span>
          <span>&gt;</span>
          <strong>Add / Edit Booking</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon">
              <Ticket size={22} />
            </div>
            <div>
              <h1 className="page-title">Add / Edit Booking</h1>
              <p className="page-subtitle">
                Create a new bus booking or issue an admin counter ticket.
              </p>
            </div>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={handleSaveBooking}>
              <CheckCircle2 size={16} />
              <span>Save Booking</span>
            </button>
          </div>
        </div>

        <div className="split-grid-main">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Journey &amp; Customer Details</div>
              </div>
              <div className="card-body form-grid">
                <div className="form-field">
                  <label>From (Source) *</label>
                  <select className="form-control" value={formFrom} onChange={(e) => setFormFrom(e.target.value)}>
                    <option>Delhi</option>
                    <option>Patna</option>
                    <option>Mumbai</option>
                    <option>Bengaluru</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>To (Destination) *</label>
                  <select className="form-control" value={formTo} onChange={(e) => setFormTo(e.target.value)}>
                    <option>Jaipur</option>
                    <option>Lucknow</option>
                    <option>Ranchi</option>
                    <option>Hyderabad</option>
                    <option>Pune</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Travel Date *</label>
                  <input className="form-control" value={formDate} onChange={(e) => setFormDate(e.target.value)} />
                </div>
                <div className="form-field">
                  <label>Bus Operator *</label>
                  <select className="form-control" value={formOperator} onChange={(e) => setFormOperator(e.target.value)}>
                    <option>RS Travels</option>
                    <option>UP Roadways</option>
                    <option>SRS Travels</option>
                    <option>Bihar Travels</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Customer Name *</label>
                  <input className="form-control" value={formCustomer} onChange={(e) => setFormCustomer(e.target.value)} />
                </div>
                <div className="form-field">
                  <label>Mobile Number *</label>
                  <input className="form-control" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} />
                </div>
                <div className="form-field" style={{ gridColumn: '1 / -1' }}>
                  <label>Bus Coach *</label>
                  <select className="form-control" value={formBus} onChange={(e) => setFormBus(e.target.value)}>
                    <option>Volvo AC Seater (2+2)</option>
                    <option>BharatBenz AC Sleeper (2+1)</option>
                    <option>Scania Metrolink Multi-Axle</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Seat Selection (Lower Deck 2+2)</div>
                <div style={{ display: 'flex', gap: 14, fontSize: 12.5, fontWeight: 600 }}>
                  <span style={{ color: '#16a34a' }}>■ Available</span>
                  <span style={{ color: '#1458e8' }}>■ Selected</span>
                  <span style={{ color: '#e11d48' }}>■ Booked</span>
                </div>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    border: '2px solid #cbd5e1',
                    borderRadius: 22,
                    padding: 18,
                    background: '#f8fafc',
                    width: '100%',
                    maxWidth: 340,
                  }}
                >
                  <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 12 }}>
                    DRIVER CABIN → LOWER DECK
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {SEAT_LAYOUT_ROWS.map((row, idx) => (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 20px 1fr 1fr', gap: 8 }}>
                        {row.slice(0, 2).map((s) => {
                          const isBooked = BOOKED_SEATS.includes(s);
                          const isSel = selectedSeats.includes(s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => toggleSeat(s)}
                              style={{
                                height: 38,
                                borderRadius: 8,
                                fontWeight: 700,
                                fontSize: 12.5,
                                cursor: isBooked ? 'not-allowed' : 'pointer',
                                border: '1px solid',
                                borderColor: isBooked ? '#fecdd3' : isSel ? '#1458e8' : '#86efac',
                                background: isBooked ? '#ffe4e6' : isSel ? '#1458e8' : '#dcfce7',
                                color: isBooked ? '#be123c' : isSel ? '#ffffff' : '#15803d',
                              }}
                            >
                              {s}
                            </button>
                          );
                        })}
                        <div />
                        {row.slice(2).map((s) => {
                          const isBooked = BOOKED_SEATS.includes(s);
                          const isSel = selectedSeats.includes(s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => toggleSeat(s)}
                              style={{
                                height: 38,
                                borderRadius: 8,
                                fontWeight: 700,
                                fontSize: 12.5,
                                cursor: isBooked ? 'not-allowed' : 'pointer',
                                border: '1px solid',
                                borderColor: isBooked ? '#fecdd3' : isSel ? '#1458e8' : '#86efac',
                                background: isBooked ? '#ffe4e6' : isSel ? '#1458e8' : '#dcfce7',
                                color: isBooked ? '#be123c' : isSel ? '#ffffff' : '#15803d',
                              }}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                  Selected Seats: {selectedSeats.join(', ') || 'None'} ({selectedSeats.length} Seats)
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Fare &amp; Payment Details</div>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Seat Fare ({selectedSeats.length} x ₹799)</span>
                  <strong>{formatINR(subtotal)}</strong>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="form-control"
                    style={{ flex: 1, height: 34 }}
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Coupon code"
                  />
                  <button className="btn btn-outline btn-sm" onClick={() => notify('Coupon applied')}>
                    Apply
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
                  <span>Discount ({couponCode || 'None'})</span>
                  <strong>- {formatINR(discount)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Convenience Fee</span>
                  <strong>₹30</strong>
                </div>
                <div
                  style={{
                    borderTop: '1px solid #e2e8f0',
                    paddingTop: 10,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 17,
                    fontWeight: 800,
                    color: '#1458e8',
                  }}
                >
                  <span>Total Amount</span>
                  <span>{formatINR(total)}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Payment Method</div>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {['Online Payment', 'Cash (Offline Booking)', 'Wallet Payment', 'UPI (QR/ID)'].map((m) => (
                  <label
                    key={m}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: '1px solid',
                      borderColor: paymentMethod === m ? '#1458e8' : '#e5ecf6',
                      background: paymentMethod === m ? '#f0f6ff' : '#fff',
                      cursor: 'pointer',
                      fontSize: 13.5,
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="radio"
                      name="pm"
                      checked={paymentMethod === m}
                      onChange={() => setPaymentMethod(m)}
                    />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- CANCELLATIONS VIEW -------------------- */
  if (mode === 'cancellations') {
    const approveCancel = (item) => {
      setCancellations((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, status: 'Approved' } : c))
      );
      setSelectedCancel(null);
      notify(`Cancellation ${item.id} approved & refund initiated`);
    };
    const rejectCancel = (item) => {
      setCancellations((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, status: 'Rejected' } : c))
      );
      setSelectedCancel(null);
      notify(`Cancellation ${item.id} rejected`);
    };

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Bookings</span>
          <span>&gt;</span>
          <strong>Cancellation Requests</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon">
              <RotateCcw size={22} />
            </div>
            <div>
              <h1 className="page-title">Cancellation Management</h1>
              <p className="page-subtitle">
                Review cancellation requests, calculate deductions, and process refunds.
              </p>
            </div>
          </div>
          <button className="btn btn-outline" onClick={() => notify('Cancellation logs exported')}>
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Requests" value={cancellations.length + 318} tone="blue" icon={RotateCcw} />
          <StatCard label="Pending Review" value={cancellations.filter((c) => c.status === 'Pending').length} tone="amber" icon={Clock} />
          <StatCard label="Approved" value={cancellations.filter((c) => c.status === 'Approved').length + 280} tone="green" icon={CheckCircle2} />
          <StatCard label="Rejected" value={cancellations.filter((c) => c.status === 'Rejected').length + 12} tone="red" icon={XCircle} />
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Booking / PNR</th>
                  <th>Passenger</th>
                  <th>Route</th>
                  <th>Refundable</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {cancellations.map((c) => (
                  <tr key={c.id}>
                    <td><strong style={{ color: '#1458e8' }}>{c.id}</strong></td>
                    <td>
                      <strong>{c.bookingId}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>PNR: {c.pnr}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.customer}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{c.phone}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.route}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{c.operator}</div>
                    </td>
                    <td style={{ fontWeight: 700, color: '#16a34a' }}>{formatINR(c.refundAmount)}</td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>
                      <div className="action-btn-group">
                        <button className="tbl-icon-btn" onClick={() => setSelectedCancel(c)} title="Inspect & Process">
                          <Eye size={15} />
                        </button>
                        {c.status === 'Pending' && (
                          <>
                            <button className="tbl-icon-btn success" onClick={() => approveCancel(c)} title="Approve">
                              <CheckCircle2 size={15} />
                            </button>
                            <button className="tbl-icon-btn danger" onClick={() => rejectCancel(c)} title="Reject">
                              <XCircle size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={Boolean(selectedCancel)}
          onClose={() => setSelectedCancel(null)}
          title="Cancellation Details & Refund Breakdown"
          subtitle={selectedCancel ? `Request ${selectedCancel.id} • Booking ${selectedCancel.bookingId}` : ''}
          footer={
            selectedCancel && (
              <>
                <button className="btn btn-outline" onClick={() => setSelectedCancel(null)}>Close</button>
                {selectedCancel.status === 'Pending' && (
                  <>
                    <button className="btn btn-danger-outline" onClick={() => rejectCancel(selectedCancel)}>
                      Reject Cancellation
                    </button>
                    <button className="btn btn-success" onClick={() => approveCancel(selectedCancel)}>
                      Approve &amp; Process Refund
                    </button>
                  </>
                )}
              </>
            )
          }
        >
          {selectedCancel && (
            <div className="grid-2">
              <div style={{ padding: 14, borderRadius: 12, background: '#f8fafd', border: '1px solid #e5ecf6' }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>Passenger &amp; Reason</div>
                <div style={{ fontSize: 13.5 }}><strong>{selectedCancel.customer}</strong> ({selectedCancel.phone})</div>
                <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{selectedCancel.route} • {selectedCancel.seats}</div>
                <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>
                  Reason: {selectedCancel.reason}
                </div>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: '#f8fafd', border: '1px solid #e5ecf6', display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13.5 }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Refund Calculation</div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Total Fare Paid</span><strong>{formatINR(selectedCancel.totalFare)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc2626' }}><span>Cancellation Charge</span><strong>- {formatINR(selectedCancel.cancellationCharge)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc2626' }}><span>Convenience Fee</span><strong>- {formatINR(selectedCancel.convenienceFee)}</strong></div>
                <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: '#16a34a', fontSize: 16 }}>
                  <span>Refundable Amount</span><span>{formatINR(selectedCancel.refundAmount)}</span>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  /* -------------------- REFUNDS VIEW -------------------- */
  if (mode === 'refunds') {
    const processRefund = (r, status) => {
      setRefunds((prev) => prev.map((x) => (x.id === r.id ? { ...x, status } : x)));
      setSelectedRefund(null);
      notify(`Refund ${r.id} marked as ${status}`);
    };

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Bookings</span>
          <span>&gt;</span>
          <strong>Refund Management</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><Wallet size={22} /></div>
            <div>
              <h1 className="page-title">Refund Management</h1>
              <p className="page-subtitle">Verify calculations and disburse customer refunds.</p>
            </div>
          </div>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Refunds" value={refunds.length + 245} tone="blue" icon={Wallet} />
          <StatCard label="Pending Refunds" value={refunds.filter((r) => r.status === 'Pending').length} tone="amber" icon={Clock} />
          <StatCard label="Completed Refunds" value={refunds.filter((r) => r.status === 'Completed').length + 218} tone="green" icon={CheckCircle2} />
          <StatCard label="Refunded Value" value="₹4,82,910" tone="purple" icon={RotateCcw} />
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Refund ID</th>
                  <th>Booking ID</th>
                  <th>Customer</th>
                  <th>Route</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {refunds.map((r) => (
                  <tr key={r.id}>
                    <td><strong style={{ color: '#1458e8' }}>{r.id}</strong></td>
                    <td><strong>{r.bookingId}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.customer}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.phone}</div>
                    </td>
                    <td>{r.route}</td>
                    <td>{r.method}</td>
                    <td style={{ fontWeight: 700, color: '#16a34a' }}>{formatINR(r.amount)}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>
                      <button className="btn btn-outline btn-sm" onClick={() => setSelectedRefund(r)}>
                        Process
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={Boolean(selectedRefund)}
          onClose={() => setSelectedRefund(null)}
          title="Refund Details & Processing"
          subtitle={selectedRefund ? `Refund ID: ${selectedRefund.id} • Booking ${selectedRefund.bookingId}` : ''}
          footer={
            selectedRefund && (
              <>
                <button className="btn btn-outline" onClick={() => setSelectedRefund(null)}>Close</button>
                <button className="btn btn-danger-outline" onClick={() => processRefund(selectedRefund, 'Rejected')}>Reject Refund</button>
                <button className="btn btn-success" onClick={() => processRefund(selectedRefund, 'Completed')}>Approve &amp; Process Refund</button>
              </>
            )
          }
        >
          {selectedRefund && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5 }}>
              <div style={{ padding: 14, borderRadius: 12, background: '#ecfdf3', border: '1px solid #bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>Refundable Amount</div>
                  <div style={{ fontSize: 12.5, color: '#475569' }}>Credit via {selectedRefund.method}</div>
                </div>
                <strong style={{ fontSize: 22, color: '#15803d' }}>{formatINR(selectedRefund.amount)}</strong>
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: '#f8fafd', border: '1px solid #e5ecf6' }}>
                <strong>Reason:</strong> {selectedRefund.reason}
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  /* -------------------- RESCHEDULES VIEW -------------------- */
  if (mode === 'reschedules') {
    const updateReschedule = (item, status) => {
      setReschedules((prev) => prev.map((r) => (r.id === item.id ? { ...r, status } : r)));
      setSelectedReschedule(null);
      notify(`Reschedule request ${item.id} ${status.toLowerCase()}`);
    };

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Bookings</span>
          <span>&gt;</span>
          <strong>Reschedule Management</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><RefreshCw size={22} /></div>
            <div>
              <h1 className="page-title">Reschedule Management</h1>
              <p className="page-subtitle">Manage journey date change requests and reschedule fee collection.</p>
            </div>
          </div>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Reschedules" value={reschedules.length + 482} tone="blue" icon={RefreshCw} />
          <StatCard label="Pending Requests" value={reschedules.filter((r) => r.status === 'Pending').length} tone="amber" icon={Clock} />
          <StatCard label="Approved" value={reschedules.filter((r) => r.status === 'Approved').length + 377} tone="green" icon={CheckCircle2} />
          <StatCard label="Reschedule Charges" value="₹1,24,600" tone="purple" icon={Wallet} />
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Booking / PNR</th>
                  <th>Passenger</th>
                  <th>Current Travel</th>
                  <th>New Travel (Requested)</th>
                  <th>Charge</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {reschedules.map((r) => (
                  <tr key={r.id}>
                    <td><strong style={{ color: '#1458e8' }}>{r.id}</strong></td>
                    <td><strong>{r.bookingId}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>PNR: {r.pnr}</div></td>
                    <td><div style={{ fontWeight: 600 }}>{r.customer}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{r.route}</div></td>
                    <td>{r.currentTravel}</td>
                    <td style={{ fontWeight: 600, color: '#1458e8' }}>{r.newTravel}</td>
                    <td style={{ fontWeight: 700 }}>{formatINR(r.charge)}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>
                      <div className="action-btn-group">
                        <button className="tbl-icon-btn" onClick={() => setSelectedReschedule(r)} title="Review Request">
                          <Eye size={15} />
                        </button>
                        {r.status === 'Pending' && (
                          <>
                            <button className="tbl-icon-btn success" onClick={() => updateReschedule(r, 'Approved')} title="Approve">
                              <CheckCircle2 size={15} />
                            </button>
                            <button className="tbl-icon-btn danger" onClick={() => updateReschedule(r, 'Rejected')} title="Reject">
                              <XCircle size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={Boolean(selectedReschedule)}
          onClose={() => setSelectedReschedule(null)}
          title="Reschedule Details & Approval"
          subtitle={selectedReschedule ? `${selectedReschedule.id} • ${selectedReschedule.bookingId}` : ''}
          footer={
            selectedReschedule && (
              <>
                <button className="btn btn-outline" onClick={() => setSelectedReschedule(null)}>Close</button>
                {selectedReschedule.status === 'Pending' && (
                  <>
                    <button className="btn btn-danger-outline" onClick={() => updateReschedule(selectedReschedule, 'Rejected')}>Reject</button>
                    <button className="btn btn-success" onClick={() => updateReschedule(selectedReschedule, 'Approved')}>Approve &amp; Reschedule</button>
                  </>
                )}
              </>
            )
          }
        >
          {selectedReschedule && (
            <div className="grid-2">
              <div style={{ padding: 14, borderRadius: 12, background: '#f0f6ff', border: '1px solid #dbeafe' }}>
                <div style={{ fontWeight: 700, color: '#1d4ed8', marginBottom: 6 }}>Original Journey</div>
                <div style={{ fontSize: 13.5 }}>{selectedReschedule.currentTravel}</div>
                <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>{selectedReschedule.route} • {selectedReschedule.seats}</div>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: '#ecfdf3', border: '1px solid #bbf7d0' }}>
                <div style={{ fontWeight: 700, color: '#15803d', marginBottom: 6 }}>Requested New Journey</div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>{selectedReschedule.newTravel}</div>
                <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>Fee + GST: {formatINR(selectedReschedule.charge)}</div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  /* -------------------- DEFAULT: ALL BOOKINGS -------------------- */
  const counts = {
    All: bookings.length,
    Confirmed: bookings.filter((b) => b.status === 'Confirmed').length,
    Pending: bookings.filter((b) => b.status === 'Pending').length,
    Cancelled: bookings.filter((b) => b.status === 'Cancelled').length,
    Refunded: bookings.filter((b) => b.status === 'Refunded').length,
  };

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Bookings</span>
        <span>&gt;</span>
        <strong>Booking Management</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Ticket size={22} /></div>
          <div>
            <h1 className="page-title">Booking Management</h1>
            <p className="page-subtitle">View, manage, track and export all customer bus ticket bookings.</p>
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={() => notify('Bookings CSV exported')}>
            <Download size={16} />
            <span>Export</span>
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/admin/bookings/new')}>
            <Plus size={16} />
            <span>Add Booking</span>
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Bookings" value={bookings.length + 12440} tone="blue" icon={Ticket} />
        <StatCard label="Confirmed Bookings" value={counts.Confirmed + 10240} tone="green" icon={CheckCircle2} />
        <StatCard label="Pending Bookings" value={counts.Pending + 810} tone="amber" icon={Clock} />
        <StatCard label="Cancelled Bookings" value={counts.Cancelled + 1045} tone="red" icon={XCircle} />
        <StatCard label="Refunded" value={counts.Refunded + 324} tone="purple" icon={RotateCcw} />
      </div>

      <div className="pill-tabs">
        {['All', 'Confirmed', 'Pending', 'Cancelled', 'Refunded'].map((tab) => (
          <button
            key={tab}
            className={`pill-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab);
              setPage(1);
            }}
          >
            {tab} ({counts[tab]})
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input
            type="text"
            placeholder="Search by Booking ID, PNR, Customer Name, Mobile..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select className="filter-select" value={operatorFilter} onChange={(e) => setOperatorFilter(e.target.value)}>
          {operators.map((op) => (
            <option key={op} value={op}>{op === 'All' ? 'All Operators' : op}</option>
          ))}
        </select>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Status</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Pending">Pending</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
          <option value="Refunded">Refunded</option>
        </select>
        <button
          className="btn btn-outline"
          onClick={() => {
            setQuery('');
            setActiveTab('All');
            setStatusFilter('All');
            setOperatorFilter('All');
          }}
        >
          Reset
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Booking ID / PNR</th>
                <th>Customer Details</th>
                <th>Route</th>
                <th>Bus / Operator</th>
                <th>Seats</th>
                <th>Travel Date</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((b, i) => (
                <tr key={b.id}>
                  <td>{i + 1}</td>
                  <td>
                    <strong style={{ color: '#1458e8', cursor: 'pointer' }} onClick={() => setSelectedBooking(b)}>
                      {b.id}
                    </strong>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>PNR: {b.pnr}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.customer}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.phone}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.from} → {b.to}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.duration}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.operator}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.busNo}</div>
                  </td>
                  <td><strong>{b.seats.join(', ')}</strong></td>
                  <td>{b.travelDate}</td>
                  <td style={{ fontWeight: 700 }}>{formatINR(b.amount)}</td>
                  <td>
                    <StatusBadge status={b.paymentStatus} />
                  </td>
                  <td>
                    <StatusBadge status={b.status} />
                  </td>
                  <td>
                    <div className="action-btn-group">
                      <button className="tbl-icon-btn" onClick={() => setSelectedBooking(b)} title="View Details">
                        <Eye size={15} />
                      </button>
                      <button
                        className="tbl-icon-btn"
                        onClick={() => notify(`Resent e-ticket SMS & Email to ${b.customer}`)}
                        title="Resend Ticket"
                      >
                        <Send size={14} />
                      </button>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setBookings((prev) =>
                            prev.map((x) => (x.id === b.id ? { ...x, status: 'Cancelled' } : x))
                          );
                          notify(`Booking ${b.id} cancelled`);
                        }}
                        title="Cancel Booking"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DataPagination total={filteredBookings.length} page={page} onPageChange={setPage} />
      </div>

      {/* Booking Details Modal */}
      <Modal
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title="Booking Details"
        subtitle={selectedBooking ? `PNR ${selectedBooking.pnr} • Booked on ${selectedBooking.bookedOn}` : ''}
        maxWidth={820}
        footer={
          selectedBooking && (
            <>
              <button className="btn btn-outline" onClick={() => window.print()}>
                <Printer size={15} />
                <span>Print Ticket</span>
              </button>
              <button
                className="btn btn-outline"
                onClick={() => notify(`E-ticket sent to ${selectedBooking.email}`)}
              >
                <Send size={15} />
                <span>Send Ticket</span>
              </button>
              <button className="btn btn-primary" onClick={() => setSelectedBooking(null)}>
                Done
              </button>
            </>
          )
        }
      >
        {selectedBooking && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 14,
                borderRadius: 12,
                background: '#f0f6ff',
                border: '1px solid #dbeafe',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 12, color: '#64748b' }}>Booking ID</div>
                <strong style={{ fontSize: 18, color: '#1458e8' }}>{selectedBooking.id}</strong>
              </div>
              <StatusBadge status={selectedBooking.status} />
              <div>
                <div style={{ fontSize: 12, color: '#64748b' }}>Travel Date</div>
                <strong>{selectedBooking.travelDate}</strong>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#64748b' }}>Seats</div>
                <strong>{selectedBooking.seats.join(', ')}</strong>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#64748b' }}>Route</div>
                <strong>{selectedBooking.from} → {selectedBooking.to}</strong>
              </div>
            </div>

            <div className="grid-2">
              <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e5ecf6' }}>
                <div style={{ fontWeight: 700, marginBottom: 10 }}>
                  Passenger Details ({selectedBooking.passengers.length})
                </div>
                {selectedBooking.passengers.map((p, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 0',
                      borderBottom: idx === 0 ? '1px solid #f1f5f9' : 'none',
                      fontSize: 13.3,
                    }}
                  >
                    <div>
                      <strong>{p.name}</strong> {p.primary && <span className="status-badge badge-info">Primary</span>}
                      <div style={{ fontSize: 12, color: '#64748b' }}>{p.gender}, {p.age} yrs</div>
                    </div>
                    <strong>Seat {p.seat}</strong>
                  </div>
                ))}
              </div>

              <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e5ecf6', fontSize: 13.3, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Fare &amp; Payment Breakdown</div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Ticket Subtotal</span>
                  <strong>{formatINR(selectedBooking.seatFare * selectedBooking.seats.length)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
                  <span>Discount ({selectedBooking.coupon || 'None'})</span>
                  <strong>- {formatINR(selectedBooking.discount)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Convenience Fee</span>
                  <strong>{formatINR(selectedBooking.convenienceFee)}</strong>
                </div>
                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 7, display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15, color: '#1458e8' }}>
                  <span>Total Paid ({selectedBooking.paymentMethod})</span>
                  <span>{formatINR(selectedBooking.amount)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
