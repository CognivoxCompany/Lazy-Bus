import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bus,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Layers,
  Sparkles,
  CheckCircle2,
  Wrench,
  XCircle,
  Camera,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { uploadImageToCloudinary } from '../../utils/cloudinary';

const ALL_AMENITY_OPTIONS = [
  'AC',
  'Wi-Fi',
  'Charging Port',
  'Reading Light',
  'Water Bottle',
  'Blanket',
  'Pillow',
  'TV / Entertainment',
  'Snack / Meal',
  'Restroom (Toilet)',
];

export default function Buses({ mode = 'list' }) {
  const { buses, setBuses, busTypes, setBusTypes, amenities, setAmenities, settings, notify } = useAdminData();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editorTab, setEditorTab] = useState('Basic Details');

  // Bus Editor state
  const [busForm, setBusForm] = useState({
    name: 'Volvo 9600',
    regNo: 'BR01PE3456',
    operator: 'National Travels',
    type: 'A/C Sleeper (2+1)',
    seats: 36,
    model: 'Volvo 9600',
    year: 2024,
    color: 'Blue',
    imageUrl: '/logo.jpeg',
    amenities: ['AC', 'Wi-Fi', 'Charging Port', 'Reading Light', 'Blanket', 'Pillow', 'Restroom (Toilet)'],
    gpsTracking: true,
    liveTracking: true,
    status: 'Active',
    description: 'Premium A/C sleeper bus with comfortable berths, charging points and onboard amenities.',
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await uploadImageToCloudinary(file, {
        cloudName: settings.cloudinaryCloudName,
        uploadPreset: settings.cloudinaryUploadPreset,
      });
      setBusForm((prev) => ({ ...prev, imageUrl: res.url }));
      notify(
        res.source === 'cloudinary'
          ? 'Bus image uploaded to Cloudinary!'
          : 'Bus image preview loaded (set Unsigned Upload Preset in Settings for direct browser upload)'
      );
    } catch {
      notify('Image upload failed — check Cloudinary preset');
    } finally {
      setUploadingImage(false);
    }
  };

  // Modals for Bus Types & Amenities
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [newType, setNewType] = useState({ name: '', description: '', config: '2 + 2', status: 'Active' });
  const [amenityModalOpen, setAmenityModalOpen] = useState(false);
  const [newAmenity, setNewAmenity] = useState({ name: '', description: '' });

  /* -------------------- ADD / EDIT BUS EDITOR VIEW -------------------- */
  if (mode === 'editor') {
    const toggleAmenity = (am) => {
      setBusForm((prev) => ({
        ...prev,
        amenities: prev.amenities.includes(am)
          ? prev.amenities.filter((x) => x !== am)
          : [...prev.amenities, am],
      }));
    };

    const handleSaveBus = () => {
      const created = {
        id: 'BUS-' + Math.floor(110 + Math.random() * 800),
        ...busForm,
        seats: Number(busForm.seats) || 36,
        rating: 4.8,
      };
      setBuses((prev) => [created, ...prev]);
      notify(`Bus "${busForm.name}" (${busForm.regNo}) saved successfully!`);
      navigate('/admin/buses');
    };

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Buses</span>
          <span>&gt;</span>
          <strong>Add / Edit Bus</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><Bus size={22} /></div>
            <div>
              <h1 className="page-title">Add / Edit Bus</h1>
              <p className="page-subtitle">Configure bus specifications, seat layout, amenities, and GPS tracking.</p>
            </div>
          </div>
          <div className="page-actions">
            <button className="btn btn-outline" onClick={() => navigate('/admin/buses')}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSaveBus}>
              <CheckCircle2 size={16} />
              <span>Save Bus</span>
            </button>
          </div>
        </div>

        <div className="pill-tabs">
          {['Basic Details', 'Seat Layout', 'Amenities', 'Pricing & Policy'].map((t) => (
            <button
              key={t}
              className={`pill-tab ${editorTab === t ? 'active' : ''}`}
              onClick={() => setEditorTab(t)}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="split-grid-main">
          <div className="card">
            <div className="card-header">
              <div className="card-title">{editorTab}</div>
            </div>
            <div className="card-body form-grid">
              <div className="form-field">
                <label>Bus Name *</label>
                <input
                  className="form-control"
                  value={busForm.name}
                  onChange={(e) => setBusForm({ ...busForm, name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Bus Number / Registration No. *</label>
                <input
                  className="form-control"
                  value={busForm.regNo}
                  onChange={(e) => setBusForm({ ...busForm, regNo: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Operator *</label>
                <select
                  className="form-control"
                  value={busForm.operator}
                  onChange={(e) => setBusForm({ ...busForm, operator: e.target.value })}
                >
                  <option>National Travels</option>
                  <option>RS Travels</option>
                  <option>SRS Travels</option>
                  <option>UP Roadways</option>
                </select>
              </div>
              <div className="form-field">
                <label>Bus Type *</label>
                <select
                  className="form-control"
                  value={busForm.type}
                  onChange={(e) => setBusForm({ ...busForm, type: e.target.value })}
                >
                  <option>A/C Sleeper (2+1)</option>
                  <option>A/C Seater (2+2)</option>
                  <option>A/C Semi Sleeper</option>
                  <option>Non A/C Seater</option>
                </select>
              </div>
              <div className="form-field">
                <label>Total Seats *</label>
                <input
                  type="number"
                  className="form-control"
                  value={busForm.seats}
                  onChange={(e) => setBusForm({ ...busForm, seats: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Manufacture Year</label>
                <input
                  type="number"
                  className="form-control"
                  value={busForm.year}
                  onChange={(e) => setBusForm({ ...busForm, year: e.target.value })}
                />
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 24, flexWrap: 'wrap', padding: '10px 0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, fontWeight: 600 }}>
                  <button
                    type="button"
                    className={`toggle-switch ${busForm.status === 'Active' ? 'on' : ''}`}
                    onClick={() => setBusForm({ ...busForm, status: busForm.status === 'Active' ? 'Inactive' : 'Active' })}
                  >
                    <div className="toggle-knob" />
                  </button>
                  <span>Service Status: {busForm.status}</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, fontWeight: 600 }}>
                  <button
                    type="button"
                    className={`toggle-switch ${busForm.gpsTracking ? 'on' : ''}`}
                    onClick={() => setBusForm({ ...busForm, gpsTracking: !busForm.gpsTracking })}
                  >
                    <div className="toggle-knob" />
                  </button>
                  <span>GPS Tracking</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, fontWeight: 600 }}>
                  <button
                    type="button"
                    className={`toggle-switch ${busForm.liveTracking ? 'on' : ''}`}
                    onClick={() => setBusForm({ ...busForm, liveTracking: !busForm.liveTracking })}
                  >
                    <div className="toggle-knob" />
                  </button>
                  <span>Live Tracking</span>
                </label>
              </div>

              <div className="form-field" style={{ gridColumn: '1 / -1' }}>
                <label>Description</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={busForm.description}
                  onChange={(e) => setBusForm({ ...busForm, description: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ overflow: 'hidden' }}>
              <div style={{ background: '#071b4d', padding: 10, display: 'flex', justifyContent: 'center', position: 'relative' }}>
                <img
                  src={busForm.imageUrl || '/logo.jpeg'}
                  alt="LazyBus Coach"
                  style={{ width: '100%', height: 155, objectFit: 'contain', display: 'block', borderRadius: 10 }}
                />
                <label
                  style={{
                    position: 'absolute',
                    right: 16,
                    bottom: 16,
                    background: 'rgba(15, 23, 42, 0.85)',
                    color: '#ffffff',
                    padding: '6px 11px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  <Camera size={14} />
                  <span>{uploadingImage ? 'Uploading...' : 'Change Image'}</span>
                  <input type="file" accept="image/*" hidden onChange={handleImagePick} />
                </label>
              </div>
              <div className="card-body">
                <div style={{ fontWeight: 700, fontSize: 15 }}>{busForm.name}</div>
                <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                  {busForm.regNo} • {busForm.operator}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Amenities Selection</div>
              </div>
              <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {ALL_AMENITY_OPTIONS.map((am) => (
                  <label key={am} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={busForm.amenities.includes(am)}
                      onChange={() => toggleAmenity(am)}
                    />
                    <span>{am}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- BUS TYPES VIEW -------------------- */
  if (mode === 'types') {
    const saveType = () => {
      if (!newType.name.trim()) return;
      setBusTypes((prev) => [
        ...prev,
        { id: prev.length + 1, ...newType, totalBuses: 10, accent: '#2563eb' },
      ]);
      setNewType({ name: '', description: '', config: '2 + 2', status: 'Active' });
      setTypeModalOpen(false);
      notify('New bus type added');
    };

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Buses</span><span>&gt;</span><strong>Bus Types</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><Layers size={22} /></div>
            <div>
              <h1 className="page-title">Bus Types Management</h1>
              <p className="page-subtitle">Create and manage different bus types and seat layouts.</p>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setTypeModalOpen(true)}>
            <Plus size={16} />
            <span>Add New Bus Type</span>
          </button>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Bus Types" value={busTypes.length} tone="blue" icon={Layers} />
          <StatCard label="Active Types" value={busTypes.filter((t) => t.status === 'Active').length} tone="green" icon={CheckCircle2} />
          <StatCard label="Inactive Types" value={busTypes.filter((t) => t.status !== 'Active').length} tone="amber" icon={XCircle} />
          <StatCard label="Buses (All Types)" value={452} tone="purple" icon={Bus} />
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Bus Type</th>
                  <th>Description</th>
                  <th>Seat Configuration</th>
                  <th>Total Buses</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {busTypes.map((t, idx) => (
                  <tr key={t.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <span
                        className="status-badge"
                        style={{ background: `${t.accent}18`, color: t.accent, fontWeight: 700 }}
                      >
                        {t.name}
                      </span>
                    </td>
                    <td style={{ maxWidth: 360, color: '#475569' }}>{t.description}</td>
                    <td><strong>{t.config}</strong></td>
                    <td><span className="status-badge badge-info">{t.totalBuses}</span></td>
                    <td><StatusBadge status={t.status} /></td>
                    <td>
                      <div className="action-btn-group">
                        <button
                          className="tbl-icon-btn danger"
                          onClick={() => {
                            setBusTypes((prev) => prev.filter((x) => x.id !== t.id));
                            notify(`Removed bus type "${t.name}"`);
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
          open={typeModalOpen}
          onClose={() => setTypeModalOpen(false)}
          title="Add New Bus Type"
          maxWidth={480}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setTypeModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveType}>Save Bus Type</button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-field">
              <label>Bus Type Name</label>
              <input className="form-control" value={newType.name} onChange={(e) => setNewType({ ...newType, name: e.target.value })} placeholder="e.g., Volvo Multi-Axle" />
            </div>
            <div className="form-field">
              <label>Seat Configuration</label>
              <input className="form-control" value={newType.config} onChange={(e) => setNewType({ ...newType, config: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Description</label>
              <textarea className="form-control" rows={2} value={newType.description} onChange={(e) => setNewType({ ...newType, description: e.target.value })} />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  /* -------------------- AMENITIES VIEW -------------------- */
  if (mode === 'amenities') {
    const toggleAmenityRow = (id) => {
      setAmenities((prev) => prev.map((a) => (a.id === id ? { ...a, status: !a.status } : a)));
    };

    const addAmenity = () => {
      if (!newAmenity.name.trim()) return;
      setAmenities((prev) => [
        ...prev,
        { id: prev.length + 1, name: newAmenity.name, description: newAmenity.description, busesCount: 0, status: true },
      ]);
      setNewAmenity({ name: '', description: '' });
      setAmenityModalOpen(false);
      notify('Amenity added successfully');
    };

    return (
      <div>
        <div className="breadcrumb-row">
          <span>Buses</span><span>&gt;</span><strong>Amenities</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><Sparkles size={22} /></div>
            <div>
              <h1 className="page-title">Amenities Management</h1>
              <p className="page-subtitle">Create, toggle, and assign onboard bus amenities.</p>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setAmenityModalOpen(true)}>
            <Plus size={16} />
            <span>Add New Amenity</span>
          </button>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Amenities" value={amenities.length} tone="blue" icon={Sparkles} />
          <StatCard label="Active Amenities" value={amenities.filter((a) => a.status).length} tone="green" icon={CheckCircle2} />
          <StatCard label="Inactive Amenities" value={amenities.filter((a) => !a.status).length} tone="amber" icon={XCircle} />
          <StatCard label="Buses with Amenities" value={452} tone="purple" icon={Bus} />
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Amenity Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Used in Buses</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {amenities.map((a, idx) => (
                  <tr key={a.id}>
                    <td>{idx + 1}</td>
                    <td><strong>{a.name}</strong></td>
                    <td style={{ color: '#475569' }}>{a.description}</td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <button
                          className={`toggle-switch ${a.status ? 'on' : ''}`}
                          onClick={() => toggleAmenityRow(a.id)}
                        >
                          <div className="toggle-knob" />
                        </button>
                        <span style={{ fontSize: 12.5, fontWeight: 600 }}>{a.status ? 'Active' : 'Inactive'}</span>
                      </div>
                    </td>
                    <td><span className="status-badge badge-info">{a.busesCount}</span></td>
                    <td>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setAmenities((prev) => prev.filter((x) => x.id !== a.id));
                          notify(`Deleted amenity "${a.name}"`);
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
          open={amenityModalOpen}
          onClose={() => setAmenityModalOpen(false)}
          title="Add New Amenity"
          maxWidth={460}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setAmenityModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addAmenity}>Save Amenity</button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-field">
              <label>Amenity Name</label>
              <input className="form-control" value={newAmenity.name} onChange={(e) => setNewAmenity({ ...newAmenity, name: e.target.value })} placeholder="e.g., Live Tracking Screen" />
            </div>
            <div className="form-field">
              <label>Description</label>
              <textarea className="form-control" rows={2} value={newAmenity.description} onChange={(e) => setNewAmenity({ ...newAmenity, description: e.target.value })} />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  /* -------------------- DEFAULT: ALL BUSES -------------------- */
  const filteredBuses = buses.filter((b) => {
    const q = query.toLowerCase();
    const matchQ =
      !q ||
      b.name.toLowerCase().includes(q) ||
      b.regNo.toLowerCase().includes(q) ||
      b.operator.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'All' || b.status === statusFilter;
    return matchQ && matchStatus;
  });

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Buses</span><span>&gt;</span><strong>All Buses</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Bus size={22} /></div>
          <div>
            <h1 className="page-title">Bus Management</h1>
            <p className="page-subtitle">Manage registered fleet, seat configurations, live GPS status and operators.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/admin/buses/editor')}>
          <Plus size={16} />
          <span>Add New Bus</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Buses" value={buses.length + 447} tone="blue" icon={Bus} />
        <StatCard label="Active Buses" value={buses.filter((b) => b.status === 'Active').length + 412} tone="green" icon={CheckCircle2} />
        <StatCard label="Under Maintenance" value={buses.filter((b) => b.status === 'Maintenance').length + 22} tone="amber" icon={Wrench} />
        <StatCard label="Inactive Buses" value={buses.filter((b) => b.status === 'Inactive').length + 14} tone="red" icon={XCircle} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input
            type="text"
            placeholder="Search by bus name, registration no., or operator..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Maintenance">Maintenance</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Bus Details</th>
                <th>Registration No.</th>
                <th>Operator</th>
                <th>Bus Type</th>
                <th>Seats</th>
                <th>GPS</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBuses.map((b, i) => (
                <tr key={b.id}>
                  <td>{i + 1}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{b.name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>★ {b.rating} • {b.amenities.slice(0, 3).join(', ')}</div>
                  </td>
                  <td><strong style={{ color: '#1458e8' }}>{b.regNo}</strong></td>
                  <td>{b.operator}</td>
                  <td>{b.type}</td>
                  <td><strong>{b.seats}</strong></td>
                  <td>
                    <span className={`status-badge ${b.gpsTracking ? 'badge-success' : 'badge-neutral'}`}>
                      {b.gpsTracking ? 'Live' : 'Off'}
                    </span>
                  </td>
                  <td><StatusBadge status={b.status} /></td>
                  <td>
                    <div className="action-btn-group">
                      <button className="tbl-icon-btn" onClick={() => navigate('/admin/buses/editor')} title="Edit Bus">
                        <Pencil size={14} />
                      </button>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setBuses((prev) => prev.filter((x) => x.id !== b.id));
                          notify(`Deleted bus ${b.regNo}`);
                        }}
                        title="Delete"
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
    </div>
  );
}
