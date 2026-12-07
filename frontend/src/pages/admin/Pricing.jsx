import React, { useState } from 'react';
import {
  IndianRupee,
  Tag,
  RefreshCw,
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

export default function Pricing({ mode = 'pricing' }) {
  const { pricing, setPricing, fareRules, setFareRules, priceHistory, setPriceHistory, notify } = useAdminData();
  const [query, setQuery] = useState('');
  const [selectedUpdate, setSelectedUpdate] = useState(priceHistory[0]);

  // Quick Fare Update state
  const [quickRoute, setQuickRoute] = useState(pricing[0]?.route || 'Delhi → Jaipur');
  const [quickPct, setQuickPct] = useState('10');
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [newRule, setNewRule] = useState({ name: '', route: 'Delhi → Jaipur', operator: 'RS Travels', busType: 'AC Seater (2+2)', fareType: 'Seasonal', baseFare: 999, finalFare: 1099, validity: '01 Jan 2027 – 31 Mar 2027' });

  /* -------------------- FARE RULES VIEW -------------------- */
  if (mode === 'rules') {
    const filteredRules = fareRules.filter(
      (r) =>
        r.name.toLowerCase().includes(query.toLowerCase()) ||
        r.route.toLowerCase().includes(query.toLowerCase()) ||
        r.operator.toLowerCase().includes(query.toLowerCase())
    );

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Pricing &amp; Fares</span><span>&gt;</span><strong>Fare Rules</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><Tag size={22} /></div>
            <div>
              <h1 className="page-title">Fare Rules Management</h1>
              <p className="page-subtitle">Configure regular, seasonal, special day, and dynamic pricing rules.</p>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setRuleModalOpen(true)}>
            <Plus size={16} />
            <span>Add Fare Rule</span>
          </button>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Fare Rules" value={fareRules.length + 242} tone="blue" icon={Tag} />
          <StatCard label="Active Rules" value={fareRules.filter((r) => r.status === 'Active').length + 207} tone="green" icon={CheckCircle2} />
          <StatCard label="Scheduled Rules" value={fareRules.filter((r) => r.status === 'Scheduled').length + 11} tone="amber" icon={Clock} />
          <StatCard label="Seasonal Rules" value={18} tone="purple" icon={TrendingUp} />
        </div>

        <div className="filter-bar">
          <div className="filter-input-wrap">
            <Search size={16} color="#64748b" />
            <input placeholder="Search by rule name, route, bus, or operator..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Rule Name</th>
                  <th>Route</th>
                  <th>Operator</th>
                  <th>Bus Type</th>
                  <th>Fare Type</th>
                  <th>Base Fare</th>
                  <th>Final Fare</th>
                  <th>Validity</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRules.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.name}</strong></td>
                    <td>{r.route}</td>
                    <td>{r.operator}</td>
                    <td>{r.busType}</td>
                    <td><span className="status-badge badge-info">{r.fareType}</span></td>
                    <td>{formatINR(r.baseFare)}</td>
                    <td><strong style={{ color: '#1458e8' }}>{formatINR(r.finalFare)}</strong></td>
                    <td>{r.validity}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setFareRules((prev) => prev.filter((x) => x.id !== r.id));
                          notify(`Deleted fare rule "${r.name}"`);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={ruleModalOpen}
          onClose={() => setRuleModalOpen(false)}
          title="Add New Fare Rule"
          maxWidth={500}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setRuleModalOpen(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (!newRule.name) return;
                  setFareRules((prev) => [
                    { id: `FR-${prev.length + 10}`, ...newRule, priority: prev.length + 1, status: 'Active' },
                    ...prev,
                  ]);
                  setRuleModalOpen(false);
                  notify(`Fare rule "${newRule.name}" created`);
                }}
              >
                Save Rule
              </button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-field"><label>Rule Name *</label><input className="form-control" value={newRule.name} onChange={(e) => setNewRule({ ...newRule, name: e.target.value })} /></div>
            <div className="form-field"><label>Route</label><input className="form-control" value={newRule.route} onChange={(e) => setNewRule({ ...newRule, route: e.target.value })} /></div>
            <div className="form-field"><label>Base Fare (₹)</label><input type="number" className="form-control" value={newRule.baseFare} onChange={(e) => setNewRule({ ...newRule, baseFare: Number(e.target.value) })} /></div>
            <div className="form-field"><label>Final Fare (₹)</label><input type="number" className="form-control" value={newRule.finalFare} onChange={(e) => setNewRule({ ...newRule, finalFare: Number(e.target.value) })} /></div>
            <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Validity Period</label><input className="form-control" value={newRule.validity} onChange={(e) => setNewRule({ ...newRule, validity: e.target.value })} /></div>
          </div>
        </Modal>
      </div>
    );
  }

  /* -------------------- PRICE UPDATE HISTORY VIEW -------------------- */
  if (mode === 'history') {
    return (
      <div>
        <div className="breadcrumb-row">
          <span>Pricing &amp; Fares</span><span>&gt;</span><strong>Price Update History</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><RefreshCw size={22} /></div>
            <div>
              <h1 className="page-title">Price Update History</h1>
              <p className="page-subtitle">Audit log of all manual, dynamic, and seasonal fare changes.</p>
            </div>
          </div>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Price Updates" value={priceHistory.length + 1243} tone="blue" icon={RefreshCw} />
          <StatCard label="Price Increases" value={826} tone="green" icon={TrendingUp} />
          <StatCard label="Price Decreases" value={312} tone="red" icon={TrendingDown} trendPositive={false} />
          <StatCard label="Manual Updates" value={946} tone="purple" icon={IndianRupee} />
        </div>

        <div className="split-grid-main">
          <div className="card">
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Update ID</th>
                    <th>Route</th>
                    <th>Operator</th>
                    <th>Update Type</th>
                    <th>Change</th>
                    <th>Old → New Fare</th>
                    <th>Updated By</th>
                  </tr>
                </thead>
                <tbody>
                  {priceHistory.map((h) => (
                    <tr
                      key={h.id}
                      className={selectedUpdate?.id === h.id ? 'selected-row' : ''}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedUpdate(h)}
                    >
                      <td><strong style={{ color: '#1458e8' }}>{h.id}</strong></td>
                      <td><strong>{h.route}</strong></td>
                      <td>{h.operator}</td>
                      <td><span className="status-badge badge-info">{h.updateType}</span></td>
                      <td>
                        <span className={`status-badge ${h.isIncrease ? 'badge-success' : 'badge-danger'}`}>
                          {h.changePct}
                        </span>
                      </td>
                      <td>{formatINR(h.oldFare)} → <strong>{formatINR(h.newFare)}</strong></td>
                      <td>{h.updatedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selectedUpdate && (
            <div className="card">
              <div className="card-header"><div className="card-title">Price Update Details</div></div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.3 }}>
                <div><strong>Update ID:</strong> {selectedUpdate.id}</div>
                <div><strong>Route:</strong> {selectedUpdate.route}</div>
                <div><strong>Operator:</strong> {selectedUpdate.operator} ({selectedUpdate.busType})</div>
                <div><strong>Changed By:</strong> {selectedUpdate.updatedBy}</div>
                <div><strong>Timestamp:</strong> {selectedUpdate.updatedOn}</div>
                <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf3', border: '1px solid #bbf7d0' }}>
                  <div>Old Fare: <strong>{formatINR(selectedUpdate.oldFare)}</strong></div>
                  <div>New Fare: <strong>{formatINR(selectedUpdate.newFare)}</strong></div>
                  <div style={{ color: '#15803d', fontWeight: 700, marginTop: 4 }}>Change: {selectedUpdate.changePct}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* -------------------- DEFAULT: TICKET PRICING -------------------- */
  const applyQuickUpdate = () => {
    const pct = Number(quickPct) || 0;
    const multiplier = 1 + pct / 100;
    setPricing((prev) =>
      prev.map((p) => {
        if (p.route !== quickRoute) return p;
        const nextFare = Math.round(p.finalFare * multiplier);
        setPriceHistory((hist) => [
          {
            id: 'PU-' + Math.floor(12850 + Math.random() * 100),
            route: p.route,
            operator: p.operator,
            busType: p.busType,
            updateType: 'Manual',
            changePct: `${pct >= 0 ? '+' : ''}${pct}%`,
            isIncrease: pct >= 0,
            oldFare: p.finalFare,
            newFare: nextFare,
            updatedBy: 'Admin (Prince Raj)',
            updatedOn: 'Just now',
          },
          ...hist,
        ]);
        return { ...p, finalFare: nextFare, updatedOn: 'Just now' };
      })
    );
    notify(`Updated ${quickRoute} fare by ${pct >= 0 ? '+' : ''}${pct}%`);
  };

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Pricing &amp; Fares</span><span>&gt;</span><strong>Ticket Pricing</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><IndianRupee size={22} /></div>
          <div>
            <h1 className="page-title">Ticket Pricing Management</h1>
            <p className="page-subtitle">Control base fares, weekend surge multipliers, and dynamic demand pricing.</p>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Active Fare Slabs" value={pricing.length + 315} tone="blue" icon={IndianRupee} />
        <StatCard label="Avg Base Fare" value="₹939" tone="green" icon={TrendingUp} />
        <StatCard label="Dynamic Surge Active" value="18 Routes" tone="purple" icon={RefreshCw} />
      </div>

      <div className="split-grid-main">
        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Operator &amp; Coach</th>
                  <th>Base Fare</th>
                  <th>Weekend Surge</th>
                  <th>Dynamic Surge</th>
                  <th>Final Fare</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pricing.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.route}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.operator}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{p.busType}</div>
                    </td>
                    <td>{formatINR(p.baseFare)}</td>
                    <td>+{p.weekendSurge}%</td>
                    <td>+{p.dynamicSurge}%</td>
                    <td><strong style={{ color: '#1458e8', fontSize: 15 }}>{formatINR(p.finalFare)}</strong></td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Quick Fare Update</div></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-field">
              <label>Select Route</label>
              <select className="form-control" value={quickRoute} onChange={(e) => setQuickRoute(e.target.value)}>
                {pricing.map((p) => (
                  <option key={p.id}>{p.route}</option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Fare Adjustment (%)</label>
              <input type="number" className="form-control" value={quickPct} onChange={(e) => setQuickPct(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={applyQuickUpdate}>
              Apply Fare Update
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
