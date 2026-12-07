import React, { useState } from 'react';
import {
  MapPin,
  Plus,
  Search,
  CheckCircle2,
  PauseCircle,
  Bus,
  Navigation,
  Trash2,
  Eye,
  Clock,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

export default function RoutesPage({ mode = 'list' }) {
  const { routes, setRoutes, stations, setStations, points, setPoints, notify } = useAdminData();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [newRoute, setNewRoute] = useState({ from: '', to: '', code: '', distance: 250, duration: '5h 00m', minFare: 599, operator: 'RS Travels' });

  const [selectedPoint, setSelectedPoint] = useState(points[0]);
  const [pointTab, setPointTab] = useState('All');
  const [pointModalOpen, setPointModalOpen] = useState(false);
  const [newPoint, setNewPoint] = useState({ name: '', city: 'Delhi', type: 'Boarding', address: '' });

  const [stationModalOpen, setStationModalOpen] = useState(false);
  const [newStation, setNewStation] = useState({ name: '', code: '', city: 'Delhi', type: 'Boarding & Dropping', address: '' });

  /* -------------------- ROUTE STATIONS VIEW -------------------- */
  if (mode === 'stations') {
    const filteredStations = stations.filter((s) => {
      const q = query.toLowerCase();
      return !q || s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
    });

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Routes</span><span>&gt;</span><strong>Route Stations</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><Navigation size={22} /></div>
            <div>
              <h1 className="page-title">Route Stations Management</h1>
              <p className="page-subtitle">Manage all boarding and dropping bus terminals across cities.</p>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setStationModalOpen(true)}>
            <Plus size={16} />
            <span>Add New Station</span>
          </button>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Stations" value={stations.length + 340} tone="blue" icon={MapPin} />
          <StatCard label="Active Stations" value={stations.filter((s) => s.status === 'Active').length + 333} tone="green" icon={CheckCircle2} />
          <StatCard label="Inactive Stations" value={stations.filter((s) => s.status !== 'Active').length + 7} tone="amber" icon={PauseCircle} />
          <StatCard label="Routes with Stations" value={1268} tone="purple" icon={Navigation} />
        </div>

        <div className="filter-bar">
          <div className="filter-input-wrap">
            <Search size={16} color="#64748b" />
            <input placeholder="Search station by name, city or code..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Station Name</th>
                  <th>Code</th>
                  <th>City</th>
                  <th>Station Type</th>
                  <th>Used in Routes</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredStations.map((s, i) => (
                  <tr key={s.id}>
                    <td>{i + 1}</td>
                    <td>
                      <strong>{s.name}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{s.address}</div>
                    </td>
                    <td><span className="status-badge badge-info">{s.code}</span></td>
                    <td>{s.city}</td>
                    <td>{s.type}</td>
                    <td><strong>{s.usedInRoutes}</strong></td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setStations((prev) => prev.filter((x) => x.id !== s.id));
                          notify(`Deleted station ${s.name}`);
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
          open={stationModalOpen}
          onClose={() => setStationModalOpen(false)}
          title="Add Route Station"
          maxWidth={500}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setStationModalOpen(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (!newStation.name) return;
                  setStations((prev) => [
                    { id: Date.now(), ...newStation, code: newStation.code || 'STN-NEW', usedInRoutes: 1, status: 'Active' },
                    ...prev,
                  ]);
                  setStationModalOpen(false);
                  notify('Route station created');
                }}
              >
                Save Station
              </button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-field"><label>Station Name *</label><input className="form-control" value={newStation.name} onChange={(e) => setNewStation({ ...newStation, name: e.target.value })} /></div>
            <div className="form-field"><label>Code</label><input className="form-control" value={newStation.code} onChange={(e) => setNewStation({ ...newStation, code: e.target.value })} placeholder="DEL-ISBT" /></div>
            <div className="form-field"><label>City</label><input className="form-control" value={newStation.city} onChange={(e) => setNewStation({ ...newStation, city: e.target.value })} /></div>
            <div className="form-field">
              <label>Type</label>
              <select className="form-control" value={newStation.type} onChange={(e) => setNewStation({ ...newStation, type: e.target.value })}>
                <option>Boarding &amp; Dropping</option>
                <option>Boarding Only</option>
                <option>Dropping Only</option>
              </select>
            </div>
            <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Address</label><input className="form-control" value={newStation.address} onChange={(e) => setNewStation({ ...newStation, address: e.target.value })} /></div>
          </div>
        </Modal>
      </div>
    );
  }

  /* -------------------- BOARDING & DROPPING POINTS VIEW -------------------- */
  if (mode === 'points') {
    const filteredPoints = points.filter((p) => {
      const q = query.toLowerCase();
      const mQ = !q || p.name.toLowerCase().includes(q) || p.city.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
      const mTab = pointTab === 'All' || p.type === pointTab;
      return mQ && mTab;
    });

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Operations</span><span>&gt;</span><strong>Boarding &amp; Dropping Points</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><MapPin size={22} /></div>
            <div>
              <h1 className="page-title">Boarding &amp; Dropping Points Management</h1>
              <p className="page-subtitle">Manage pickup/drop coordinates and route linkages.</p>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setPointModalOpen(true)}>
            <Plus size={16} />
            <span>Add Point</span>
          </button>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Points" value={points.length + 1242} tone="blue" icon={MapPin} />
          <StatCard label="Boarding Points" value={642} tone="green" icon={Navigation} />
          <StatCard label="Dropping Points" value={606} tone="amber" icon={MapPin} />
          <StatCard label="Linked Routes" value={284} tone="purple" icon={Bus} />
        </div>

        <div className="pill-tabs">
          {['All', 'Boarding', 'Dropping'].map((t) => (
            <button key={t} className={`pill-tab ${pointTab === t ? 'active' : ''}`} onClick={() => setPointTab(t)}>
              {t === 'All' ? `All Points (${points.length})` : `${t} Points`}
            </button>
          ))}
        </div>

        <div className="split-grid-main">
          <div className="card">
            <div className="card-body" style={{ paddingBottom: 10 }}>
              <div className="filter-input-wrap">
                <Search size={16} color="#64748b" />
                <input placeholder="Search by point name, code, city or area..." value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
            </div>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Point Name</th>
                    <th>Type</th>
                    <th>City</th>
                    <th>Linked Routes</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPoints.map((p) => (
                    <tr
                      key={p.id}
                      className={selectedPoint?.id === p.id ? 'selected-row' : ''}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedPoint(p)}
                    >
                      <td><strong style={{ color: '#1458e8' }}>{p.code}</strong></td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{p.name}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{p.address}</div>
                      </td>
                      <td>
                        <span className={`status-badge ${p.type === 'Boarding' ? 'badge-success' : 'badge-danger'}`}>
                          {p.type}
                        </span>
                      </td>
                      <td>{p.city}</td>
                      <td><span className="status-badge badge-info">{p.linkedRoutes} Routes</span></td>
                      <td><StatusBadge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {selectedPoint && (
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Point Location Preview</div>
                </div>
                <div className="card-body">
                  <div
                    style={{
                      height: 130,
                      borderRadius: 12,
                      background: 'linear-gradient(135deg, #e0f2fe 0%, #eff6ff 100%)',
                      border: '1px solid #bfdbfe',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 12,
                    }}
                  >
                    <MapPin size={28} color="#dc2626" />
                    <strong style={{ fontSize: 13.5, marginTop: 6 }}>{selectedPoint.name}</strong>
                  </div>
                  <div style={{ fontSize: 13, color: '#475569' }}>{selectedPoint.address}</div>
                  <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 6 }}>
                    Linked Routes: <strong>{selectedPoint.linkedRoutes}</strong> • Operators: <strong>{selectedPoint.operators}</strong>
                  </div>
                </div>
              </div>
            )}

            <div className="card">
              <div className="card-header"><div className="card-title">Points Insights</div></div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                <div><strong>Most Used Boarding:</strong> ISBT Delhi (56 routes)</div>
                <div><strong>Most Used Dropping:</strong> Jaipur Bus Stand (42 routes)</div>
                <div><strong>Top City:</strong> Delhi (422 points)</div>
              </div>
            </div>
          </div>
        </div>

        <Modal
          open={pointModalOpen}
          onClose={() => setPointModalOpen(false)}
          title="Add Boarding / Dropping Point"
          maxWidth={460}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setPointModalOpen(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (!newPoint.name) return;
                  setPoints((prev) => [
                    { id: Date.now(), code: `BP-00${prev.length + 11}`, ...newPoint, linkedRoutes: 4, operators: 3, status: 'Active' },
                    ...prev,
                  ]);
                  setPointModalOpen(false);
                  notify('Point added successfully');
                }}
              >
                Save Point
              </button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-field"><label>Point Name *</label><input className="form-control" value={newPoint.name} onChange={(e) => setNewPoint({ ...newPoint, name: e.target.value })} /></div>
            <div className="form-field">
              <label>Type</label>
              <select className="form-control" value={newPoint.type} onChange={(e) => setNewPoint({ ...newPoint, type: e.target.value })}>
                <option>Boarding</option>
                <option>Dropping</option>
              </select>
            </div>
            <div className="form-field"><label>City</label><input className="form-control" value={newPoint.city} onChange={(e) => setNewPoint({ ...newPoint, city: e.target.value })} /></div>
            <div className="form-field"><label>Address</label><input className="form-control" value={newPoint.address} onChange={(e) => setNewPoint({ ...newPoint, address: e.target.value })} /></div>
          </div>
        </Modal>
      </div>
    );
  }

  /* -------------------- DEFAULT: ALL ROUTES -------------------- */
  const filteredRoutes = routes.filter((r) => {
    const q = query.toLowerCase();
    const matchQ =
      !q ||
      r.from.toLowerCase().includes(q) ||
      r.to.toLowerCase().includes(q) ||
      r.code.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'All' || r.status === statusFilter;
    return matchQ && matchStatus;
  });

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Routes</span><span>&gt;</span><strong>All Routes</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><MapPin size={22} /></div>
          <div>
            <h1 className="page-title">Routes Management</h1>
            <p className="page-subtitle">Create, manage and update travel routes, stops, distance and base fares.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setRouteModalOpen(true)}>
          <Plus size={16} />
          <span>Add New Route</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Routes" value={routes.length + 1260} tone="blue" icon={MapPin} />
        <StatCard label="Active Routes" value={routes.filter((r) => r.status === 'Active').length + 1206} tone="green" icon={CheckCircle2} />
        <StatCard label="Inactive Routes" value={routes.filter((r) => r.status !== 'Active').length + 54} tone="amber" icon={PauseCircle} />
        <StatCard label="Total Buses on Routes" value={452} tone="purple" icon={Bus} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search route (e.g., Delhi to Jaipur)..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Route (From → To)</th>
                <th>Route Code</th>
                <th>Distance</th>
                <th>Est. Duration</th>
                <th>Buses</th>
                <th>Min. Fare</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRoutes.map((r, i) => (
                <tr key={r.id}>
                  <td>{i + 1}</td>
                  <td>
                    <strong>{r.from} → {r.to}</strong>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.stops.length} stops • {r.operator}</div>
                  </td>
                  <td><span className="status-badge badge-info">{r.code}</span></td>
                  <td>{r.distance} km</td>
                  <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={13} />{r.duration}</span></td>
                  <td><strong>{r.buses}</strong></td>
                  <td><strong>{formatINR(r.minFare)}</strong></td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>
                    <div className="action-btn-group">
                      <button
                        className="tbl-icon-btn"
                        onClick={() => notify(`${r.from} → ${r.to} Stops: ${r.stops.join(' • ')}`)}
                        title="Preview Stops"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setRoutes((prev) => prev.filter((x) => x.id !== r.id));
                          notify(`Deleted route ${r.code}`);
                        }}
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
      </div>

      <Modal
        open={routeModalOpen}
        onClose={() => setRouteModalOpen(false)}
        title="Add New Route"
        maxWidth={520}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setRouteModalOpen(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!newRoute.from || !newRoute.to) return;
                setRoutes((prev) => [
                  {
                    id: Date.now(),
                    ...newRoute,
                    code: newRoute.code || `${newRoute.from.slice(0, 3).toUpperCase()}-${newRoute.to.slice(0, 3).toUpperCase()}`,
                    buses: 8,
                    status: 'Active',
                    stops: [`${newRoute.from} ISBT`, `${newRoute.to} Central`],
                  },
                  ...prev,
                ]);
                setRouteModalOpen(false);
                notify(`Route ${newRoute.from} → ${newRoute.to} added`);
              }}
            >
              Save Route
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-field"><label>Source City *</label><input className="form-control" value={newRoute.from} onChange={(e) => setNewRoute({ ...newRoute, from: e.target.value })} /></div>
          <div className="form-field"><label>Destination City *</label><input className="form-control" value={newRoute.to} onChange={(e) => setNewRoute({ ...newRoute, to: e.target.value })} /></div>
          <div className="form-field"><label>Distance (km)</label><input type="number" className="form-control" value={newRoute.distance} onChange={(e) => setNewRoute({ ...newRoute, distance: Number(e.target.value) })} /></div>
          <div className="form-field"><label>Estimated Duration</label><input className="form-control" value={newRoute.duration} onChange={(e) => setNewRoute({ ...newRoute, duration: e.target.value })} /></div>
          <div className="form-field"><label>Minimum Fare (₹)</label><input type="number" className="form-control" value={newRoute.minFare} onChange={(e) => setNewRoute({ ...newRoute, minFare: Number(e.target.value) })} /></div>
          <div className="form-field"><label>Primary Operator</label><input className="form-control" value={newRoute.operator} onChange={(e) => setNewRoute({ ...newRoute, operator: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
