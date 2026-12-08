import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, CheckCircle2, Ban, Search, Eye, Ticket, Wallet, UserPlus, ShieldCheck, Loader2 } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow, cap } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { useServerList } from '../../hooks/useServerList';
import { usersApi } from '../../api/fleet.api';
import { formatINR, getInitials } from '../../utils/formatters';
import { fmtDate, fmtDateTime, bookingLabel } from '../../components/admin/BookingParts';

const fullName = (u) => [u.firstName, u.lastName].filter(Boolean).join(' ') || '(no name)';
const providerLabel = { email: 'Email OTP', phone: 'Phone OTP', google: 'Google' };

function Avatar({ u, size = 34 }) {
  return u.profileImage ? (
    <img src={u.profileImage} alt="" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }} />
  ) : (
    <div className="avatar-circle" style={{ width: size, height: size }}>{getInitials(fullName(u))}</div>
  );
}

function UserDetail({ id, meId, onClose, onChanged, notify }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    usersApi.get(id).then((r) => setUser(r.data.user)).catch((e) => setError(e.message));
  }, [id]);

  const toggle = async () => {
    const next = user.status === 'blocked' ? 'active' : 'blocked';
    if (next === 'blocked' && !window.confirm(`${fullName(user)} ko block karein? Ye turant logout ho jayenge aur login nahi kar payenge.`)) return;
    setBusy(true);
    setError('');
    try {
      const r = await usersApi.setStatus(user._id, next);
      setUser(r.data.user);
      notify(`${fullName(user)} ${next === 'blocked' ? 'blocked' : 'unblocked'}`);
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const isMe = user && user._id === meId;
  return (
    <Modal
      open
      onClose={onClose}
      title="User Details"
      subtitle={user ? `${cap(user.role)} • joined ${fmtDate(user.createdAt?.slice(0, 10))}` : ''}
      maxWidth={760}
      footer={user && (
        <>
          <button className="btn btn-outline" onClick={onClose}>Close</button>
          {!isMe && (
            <button className={user.status === 'blocked' ? 'btn btn-success' : 'btn btn-danger-outline'} disabled={busy} onClick={toggle}>
              {busy && <Loader2 size={15} className="spin" />} {user.status === 'blocked' ? 'Unblock User' : 'Block User'}
            </button>
          )}
        </>
      )}
    >
      <ErrorBox>{error}</ErrorBox>
      {!user && !error && <div style={{ textAlign: 'center', padding: 24 }}><Loader2 size={20} className="spin" /></div>}
      {user && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar u={user} size={52} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{fullName(user)} {isMe && <span style={{ fontSize: 12, color: '#64748b' }}>(you)</span>}</div>
              <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                <StatusBadge status={cap(user.status)} />
                {user.role === 'admin' && <span className="status-badge badge-info">Admin</span>}
              </div>
            </div>
          </div>

          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            <StatCard label="Bookings" value={user.stats.bookings} sub={user.stats.cancelled ? `${user.stats.cancelled} cancelled` : undefined} tone="blue" icon={Ticket} />
            <StatCard label="Total Spent (net)" value={formatINR(user.stats.spent)} tone="green" icon={Wallet} />
            <StatCard label="Active Logins" value={user.stats.activeSessions} tone="purple" icon={ShieldCheck} />
          </div>

          <div className="grid-2">
            <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e5ecf6', fontSize: 13.3, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Profile</div>
              <div><strong>Mobile:</strong> {user.phone || '—'} {user.phone && (user.isPhoneVerified ? '✓' : '(unverified)')}</div>
              <div><strong>Email:</strong> {user.email || '—'} {user.email && (user.isEmailVerified ? '✓' : '(unverified)')}</div>
              <div><strong>City:</strong> {user.address?.city || '—'}</div>
              <div><strong>Sign-in:</strong> {(user.authProviders || []).map((p) => providerLabel[p] || p).join(', ') || '—'}</div>
              <div><strong>Last login:</strong> {fmtDateTime(user.lastLogin)}</div>
              <div><strong>Last travel:</strong> {fmtDate(user.stats.lastTravel)}</div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e5ecf6', fontSize: 13 }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Recent bookings</div>
              {user.recentBookings.length === 0 && <div style={{ color: '#94a3b8' }}>Abhi koi booking nahi.</div>}
              {user.recentBookings.map((b) => (
                <button key={b._id} type="button" onClick={() => navigate(`/admin/bookings?id=${b._id}`)}
                  style={{ display: 'flex', width: '100%', justifyContent: 'space-between', gap: 8, padding: '6px 0', border: 0, borderBottom: '1px dashed #e2e8f0', background: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 12.5 }}>
                  <span>
                    <strong>{b.bookingNo}</strong> • {b.trip.fromCity} → {b.trip.toCity}
                    <div style={{ color: '#64748b' }}>{fmtDate(b.travelDate)} • seats {b.seats.join(', ')}</div>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <strong>{formatINR(b.fare.total)}</strong>
                    <div style={{ color: '#64748b' }}>{bookingLabel(b)}</div>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
            Bookings me wo bhi gine jaate hain jo counter par is user ke verified mobile/email se bani hain.
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function UsersPage() {
  const { notify } = useAdminData();
  const { user: me } = useAuth();
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const list = useServerList(usersApi.list, { filters: { role, status } });
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const s = list.summary || {};

  const toggle = async (u) => {
    const next = u.status === 'blocked' ? 'active' : 'blocked';
    if (next === 'blocked' && !window.confirm(`${fullName(u)} ko block karein? Ye turant logout ho jayenge aur login nahi kar payenge.`)) return;
    setBusyId(u._id);
    setActionError('');
    try {
      await usersApi.setStatus(u._id, next);
      notify(`${fullName(u)} ${next === 'blocked' ? 'blocked' : 'unblocked'}`);
      list.reload();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="breadcrumb-row"><span>Users</span><span>&gt;</span><strong>User Management</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Users size={22} /></div>
          <div>
            <h1 className="page-title">User Management</h1>
            <p className="page-subtitle">Customer aur admin accounts — bookings, kharcha, aur block / unblock.</p>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Users" value={s.total ?? '—'} sub={s.admins !== undefined ? `${s.customers} customers • ${s.admins} admins` : undefined} tone="blue" icon={Users} />
        <StatCard label="Active Accounts" value={s.active ?? '—'} tone="green" icon={CheckCircle2} />
        <StatCard label="Blocked Accounts" value={s.blocked ?? '—'} tone="red" icon={Ban} trendPositive={!s.blocked} />
        <StatCard label="New (30 days)" value={s.new30d ?? '—'} tone="purple" icon={UserPlus} />
      </div>

      <div className="pill-tabs">
        {[['', `All (${s.total ?? 0})`], ['customer', `Customers (${s.customers ?? 0})`], ['admin', `Admins (${s.admins ?? 0})`]].map(([k, l]) => (
          <button key={k} className={`pill-tab ${role === k ? 'active' : ''}`} onClick={() => setRole(k)}>{l}</button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search by name, email or mobile..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      <ErrorBox>{list.error || actionError}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>User</th><th>Role</th><th>Sign-in</th><th>Bookings</th><th>Spent (net)</th><th>Last login</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {list.items.length === 0 && (
                <EmptyRow colSpan={8} loading={list.loading}>
                  {list.search || status || role ? 'Koi user nahi mila.' : 'Abhi koi user nahi hai. Customers app/website se sign up karke yahan aayenge.'}
                </EmptyRow>
              )}
              {list.items.map((u) => {
                const isMe = u._id === me?.id;
                return (
                  <tr key={u._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar u={u} />
                        <div>
                          <div style={{ fontWeight: 700 }}>{fullName(u)} {isMe && <span style={{ fontSize: 11, color: '#64748b' }}>(you)</span>}</div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>{[u.phone, u.email].filter(Boolean).join(' • ') || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className={`status-badge ${u.role === 'admin' ? 'badge-purple' : 'badge-info'}`}>{cap(u.role)}</span></td>
                    <td style={{ fontSize: 12 }}>{(u.authProviders || []).map((p) => providerLabel[p] || p).join(', ') || '—'}</td>
                    <td>
                      <strong>{u.stats.bookings}</strong>
                      {u.stats.lastTravel && <div style={{ fontSize: 11.5, color: '#64748b' }}>last {fmtDate(u.stats.lastTravel)}</div>}
                    </td>
                    <td><strong>{formatINR(u.stats.spent)}</strong></td>
                    <td style={{ fontSize: 12 }}>{fmtDateTime(u.lastLogin)}</td>
                    <td><StatusBadge status={cap(u.status)} /></td>
                    <td>
                      <div className="action-btn-group">
                        <button className="tbl-icon-btn" title="View details" onClick={() => setOpenId(u._id)}><Eye size={15} /></button>
                        {!isMe && (busyId === u._id ? <Loader2 size={15} className="spin" /> : (
                          <button className={`tbl-icon-btn ${u.status === 'blocked' ? 'success' : 'danger'}`} title={u.status === 'blocked' ? 'Unblock' : 'Block'} onClick={() => toggle(u)}>
                            {u.status === 'blocked' ? <CheckCircle2 size={14} /> : <Ban size={14} />}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>

      {openId && <UserDetail id={openId} meId={me?.id} onClose={() => setOpenId(null)} onChanged={list.reload} notify={notify} />}
    </div>
  );
}
