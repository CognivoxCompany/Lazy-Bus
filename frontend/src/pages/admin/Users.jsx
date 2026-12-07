import React, { useState } from 'react';
import {
  Users,
  CheckCircle2,
  Ban,
  Search,
  Eye,
  Wallet,
  Award,
  Ticket,
  Plus,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR, getInitials } from '../../utils/formatters';

export default function UsersPage() {
  const { users, setUsers, notify } = useAdminData();
  const [roleTab, setRoleTab] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', phone: '', city: 'Delhi, India', role: 'Customer' });

  const filtered = users.filter((u) => {
    const q = query.toLowerCase();
    const matchRole = roleTab === 'All' || u.role === roleTab;
    const matchQ =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  const toggleBlock = (user) => {
    const nextStatus = user.status === 'Blocked' ? 'Active' : 'Blocked';
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u)));
    if (selectedUser?.id === user.id) setSelectedUser({ ...user, status: nextStatus });
    notify(`User ${user.name} marked as ${nextStatus}`);
  };

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Users</span><span>&gt;</span><strong>User Management</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Users size={22} /></div>
          <div>
            <h1 className="page-title">User Management</h1>
            <p className="page-subtitle">View customer accounts, travel operators, agents, wallet balances and status.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setAddOpen(true)}>
          <Plus size={16} />
          <span>Add New User</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Users" value={users.length + 18420} tone="blue" icon={Users} />
        <StatCard label="Active Accounts" value={users.filter((u) => u.status === 'Active').length + 17890} tone="green" icon={CheckCircle2} />
        <StatCard label="Blocked Accounts" value={users.filter((u) => u.status === 'Blocked').length + 14} tone="red" icon={Ban} trendPositive={false} />
        <StatCard label="Total Wallet Pool" value="₹24,85,200" tone="purple" icon={Wallet} />
      </div>

      <div className="pill-tabs">
        {['All', 'Customer', 'Operator', 'Agent'].map((tab) => (
          <button
            key={tab}
            className={`pill-tab ${roleTab === tab ? 'active' : ''}`}
            onClick={() => setRoleTab(tab)}
          >
            {tab === 'All' ? `All Users (${users.length})` : `${tab}s`}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search by User ID, name, email or mobile..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>User Details</th>
                <th>Role</th>
                <th>City</th>
                <th>Bookings</th>
                <th>Wallet Balance</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td><strong style={{ color: '#1458e8' }}>{u.id}</strong></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar-circle">{getInitials(u.name)}</div>
                      <div>
                        <div style={{ fontWeight: 700 }}>{u.name}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{u.phone} • {u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="status-badge badge-info">{u.role}</span></td>
                  <td>{u.city}</td>
                  <td><strong>{u.bookings}</strong></td>
                  <td><strong>{formatINR(u.wallet)}</strong></td>
                  <td><StatusBadge status={u.status} /></td>
                  <td>
                    <div className="action-btn-group">
                      <button className="tbl-icon-btn" onClick={() => setSelectedUser(u)} title="View User Details">
                        <Eye size={15} />
                      </button>
                      <button
                        className={`tbl-icon-btn ${u.status === 'Blocked' ? 'success' : 'danger'}`}
                        onClick={() => toggleBlock(u)}
                        title={u.status === 'Blocked' ? 'Unblock User' : 'Block User'}
                      >
                        <Ban size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="User Details"
        subtitle={selectedUser ? `${selectedUser.id} • Joined ${selectedUser.joined}` : ''}
        maxWidth={760}
        footer={
          selectedUser && (
            <>
              <button className="btn btn-outline" onClick={() => setSelectedUser(null)}>Close</button>
              <button
                className={selectedUser.status === 'Blocked' ? 'btn btn-success' : 'btn btn-danger-outline'}
                onClick={() => toggleBlock(selectedUser)}
              >
                {selectedUser.status === 'Blocked' ? 'Unblock User' : 'Block User'}
              </button>
            </>
          )
        }
      >
        {selectedUser && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="kpi-grid" style={{ marginBottom: 0 }}>
              <StatCard label="Total Bookings" value={selectedUser.bookings} tone="blue" icon={Ticket} />
              <StatCard label="Total Spent" value={formatINR(selectedUser.totalSpent)} tone="green" icon={Wallet} />
              <StatCard label="Wallet Balance" value={formatINR(selectedUser.wallet)} tone="purple" icon={Wallet} />
              <StatCard label="Reward Points" value={selectedUser.rewardPoints} tone="amber" icon={Award} />
            </div>

            <div className="grid-2">
              <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e5ecf6', fontSize: 13.3, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Profile Information</div>
                <div><strong>Name:</strong> {selectedUser.name}</div>
                <div><strong>Mobile:</strong> {selectedUser.phone}</div>
                <div><strong>Email:</strong> {selectedUser.email}</div>
                <div><strong>City:</strong> {selectedUser.city}</div>
                <div><strong>Last Login:</strong> {selectedUser.lastLogin}</div>
              </div>
              <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e5ecf6', fontSize: 13.3, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontWeight: 700 }}>Recent Activity</div>
                <div>• Logged in to account ({selectedUser.lastLogin})</div>
                <div>• Mobile &amp; Email OTP verified</div>
                <div>• Wallet active: {formatINR(selectedUser.wallet)}</div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New User"
        maxWidth={480}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setAddOpen(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!newUser.name) return;
                setUsers((prev) => [
                  {
                    id: `USR102${465 + prev.length}`,
                    ...newUser,
                    bookings: 0,
                    totalSpent: 0,
                    wallet: 0,
                    rewardPoints: 50,
                    joined: '08 Dec 2026',
                    lastLogin: 'Never',
                    status: 'Active',
                  },
                  ...prev,
                ]);
                setAddOpen(false);
                notify(`User ${newUser.name} created`);
              }}
            >
              Create User
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-field"><label>Full Name *</label><input className="form-control" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} /></div>
          <div className="form-field"><label>Role</label><select className="form-control" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}><option>Customer</option><option>Operator</option><option>Agent</option></select></div>
          <div className="form-field"><label>Phone</label><input className="form-control" value={newUser.phone} onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })} /></div>
          <div className="form-field"><label>Email</label><input className="form-control" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
