import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bus, Plus, Search, Pencil, Trash2, Layers, Sparkles, CheckCircle2, Wrench, XCircle, Camera, Loader2, ImageOff } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Pager, ErrorBox, EmptyRow, cap } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { busesApi, operatorsApi } from '../../api/fleet.api';

// Must match backend/src/utils/constants.js
const BUS_TYPES = ['AC Seater', 'AC Sleeper', 'Non-AC Seater', 'Non-AC Sleeper', 'AC Semi Sleeper', 'AC Premium', 'AC Seater + Sleeper', 'Non-AC Seater + Sleeper'];
// Seater + Sleeper: seats on the lower deck, sleeper berths on the upper deck.
export const isMixedType = (t) => /Seater \+ Sleeper/.test(t || '');
const AMENITIES = [
  'AC', 'Wi-Fi', 'Charging Port', 'Sleeper Berth', 'Pillow', 'Blanket', 'TV / Entertainment',
  'Water Bottle', 'Restroom', 'Snacks / Meal', 'Reading Light', 'GPS', 'CCTV', 'Emergency Exit',
];
/* Bus type = AC / Non-AC + what is inside. */
const KINDS = ['Seater', 'Sleeper', 'Seater + Sleeper', 'Semi Sleeper', 'Premium'];
const KIND_TEXT = { Seater: 'Sirf Seat', Sleeper: 'Sirf Sleeper', 'Seater + Sleeper': 'Seat + Sleeper dono', 'Semi Sleeper': 'Semi Sleeper', Premium: 'Premium (2+1)' };
const acOf = (t) => (/^Non-AC/.test(t || '') ? 'Non-AC' : 'AC');
const kindOf = (t) => (t || '').replace(/^(Non-AC|AC) /, '');
const typeOf = (ac, kind) => `${ac} ${kind}`;

/** Same decks the server builds (utils/seatLayout.js): what the customer will see. */
function DeckPreview({ type, seats, berths }) {
  const sleeper = /Sleeper$/.test(type) && !isMixedType(type) && !/Semi/.test(type);
  // [name, count, cols, aisle, isBerth, label of seat i]
  let decks;
  if (isMixedType(type)) decks = [['Neeche (Lower) — seats', seats, 4, 2, false, (i) => String(i + 1)], ['Upar (Upper) — sleeper', berths, 3, 1, true, (i) => `U${i + 1}`]];
  else if (sleeper) {
    const lower = Math.ceil(seats / 2);
    decks = [['Neeche (Lower) — sleeper', lower, 3, 1, true, (i) => String(i + 1)], ['Upar (Upper) — sleeper', Math.floor(seats / 2), 3, 1, true, (i) => String(lower + i + 1)]];
  } else decks = [['Seats', seats, /Premium/.test(type) ? 3 : 4, 2, false, (i) => String(i + 1)]];
  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      {decks.filter((d) => d[1] > 0).map(([name, count, cols, aisle, bed, label]) => (
        <div key={name} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 12, background: '#f8fafc' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>{name} ({Math.min(count, 60)})</div>
          <div style={{ fontSize: 10.5, color: '#94a3b8', textAlign: 'right', marginBottom: 6, borderBottom: '1px dashed #cbd5e1', paddingBottom: 4 }}>Aage (driver) ▲</div>
          <div style={{ display: 'grid', gridTemplateColumns: Array.from({ length: cols }, (_, c) => (c === aisle ? '18px auto' : 'auto')).join(' '), gap: 6, justifyContent: 'start' }}>
            {Array.from({ length: Math.min(count, 60) }, (_, i) => {
              const c = i % cols;
              return (
                <React.Fragment key={i}>
                  {c === aisle && <span />}
                  <span style={{
                    width: bed ? 34 : 32, height: bed ? 56 : 32, borderRadius: bed ? 6 : 7,
                    border: `1.5px solid ${bed ? '#7c3aed' : '#2563eb'}`, background: bed ? '#f5f3ff' : '#eff6ff',
                    color: bed ? '#6d28d9' : '#1d4ed8', fontSize: 11, fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>{label(i)}</span>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

const TYPE_INFO = {
  'AC Seater': { config: '2 + 2', accent: '#2563eb', description: 'Air-conditioned seating for short and long routes.' },
  'AC Sleeper': { config: '2 + 1 berths', accent: '#dc2626', description: 'Air-conditioned sleeper berths for overnight journeys.' },
  'Non-AC Seater': { config: '3 + 2', accent: '#d97706', description: 'Economy seating with regular amenities.' },
  'Non-AC Sleeper': { config: '2 + 1 berths', accent: '#7c3aed', description: 'Budget sleeper for long-distance travel.' },
  'AC Semi Sleeper': { config: '2 + 2 recliner', accent: '#0891b2', description: 'Recliner seats with extra comfort.' },
  'AC Premium': { config: '2 + 1 luxury', accent: '#4f46e5', description: 'Wider seats, more legroom and luxury amenities.' },
  'AC Seater + Sleeper': { config: '2 + 2 seats, 2 + 1 berths', accent: '#0f766e', description: 'Seats on the lower deck, sleeper berths upstairs.' },
  'Non-AC Seater + Sleeper': { config: '2 + 2 seats, 2 + 1 berths', accent: '#b45309', description: 'Budget seats below, sleeper berths upstairs.' },
};
const MAX_IMAGE = 2 * 1024 * 1024;

const EMPTY_BUS = {
  operator: '', name: '', regNo: '', type: 'AC Seater', totalSeats: 40, seaterSeats: 25, sleeperSeats: 15, model: '', year: '',
  color: '', amenities: ['AC', 'Charging Port'], gpsTracking: false, status: 'active', description: '',
};

/* ============================ EDITOR ============================ */
function BusEditor() {
  const { notify } = useAdminData();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const id = params.get('id');

  const [form, setForm] = useState(EMPTY_BUS);
  const [operators, setOperators] = useState([]);
  const [imageUrl, setImageUrl] = useState('');
  const [pendingFile, setPendingFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [ops, bus] = await Promise.all([
          operatorsApi.list({ limit: 100 }),
          id ? busesApi.get(id) : null,
        ]);
        if (!alive) return;
        setOperators(ops.data.items);
        if (bus) {
          const b = bus.data.item;
          setForm({
            operator: b.operator?._id || '', name: b.name, regNo: b.regNo, type: b.type, totalSeats: b.totalSeats,
            sleeperSeats: isMixedType(b.type) ? b.sleeperSeats || 0 : 15,
            seaterSeats: isMixedType(b.type) ? b.totalSeats - (b.sleeperSeats || 0) : 25,
            model: b.model || '', year: b.year || '', color: b.color || '', amenities: b.amenities || [],
            gpsTracking: Boolean(b.gpsTracking), status: b.status, description: b.description || '',
          });
          setImageUrl(b.imageUrl || '');
        } else if (ops.data.items[0]) {
          setForm((f) => ({ ...f, operator: ops.data.items.find((o) => o.status === 'active')?._id || ops.data.items[0]._id }));
        }
      } catch (e) {
        if (alive) setError(e.message);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [id]);

  const preview = useMemo(() => (pendingFile ? URL.createObjectURL(pendingFile) : imageUrl), [pendingFile, imageUrl]);
  useEffect(() => () => { if (pendingFile) URL.revokeObjectURL(preview); }, [pendingFile, preview]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const mixed = isMixedType(form.type);
  const toggleAmenity = (am) => set('amenities', form.amenities.includes(am) ? form.amenities.filter((x) => x !== am) : [...form.amenities, am]);

  const pickImage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setError('Sirf JPG, PNG ya WEBP image chalegi.');
    if (file.size > MAX_IMAGE) return setError('Image 2 MB se chhoti honi chahiye.');
    setError('');
    setPendingFile(file);
  };

  const removeImage = async () => {
    if (pendingFile) return setPendingFile(null);
    if (!id) return;
    try {
      await busesApi.removeImage(id);
      setImageUrl('');
      notify('Bus image removed');
    } catch (e) {
      setError(e.message);
    }
  };

  const save = async () => {
    setSaving(true);
    setError('');
    const body = {
      operator: form.operator,
      name: form.name.trim(),
      regNo: form.regNo.trim(),
      type: form.type,
      ...(mixed
        ? { totalSeats: Number(form.seaterSeats) + Number(form.sleeperSeats), sleeperSeats: Number(form.sleeperSeats) }
        : { totalSeats: Number(form.totalSeats), sleeperSeats: 0 }),
      model: form.model.trim(),
      color: form.color.trim(),
      amenities: form.amenities,
      gpsTracking: form.gpsTracking,
      status: form.status,
      description: form.description.trim(),
    };
    if (form.year !== '') body.year = Number(form.year);
    try {
      const r = id ? await busesApi.update(id, body) : await busesApi.create(body);
      const busId = r.data.item._id;
      if (pendingFile) {
        try {
          await busesApi.uploadImage(busId, pendingFile);
        } catch (e) {
          notify(`Bus saved, but image upload failed: ${e.message}`);
          navigate(`/admin/buses/editor?id=${busId}`, { replace: true });
          return;
        }
      }
      notify(`Bus ${body.name} (${r.data.item.regNo}) saved`);
      navigate('/admin/buses');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}><Loader2 size={22} className="spin" /></div>;

  const noOperators = operators.length === 0;
  const mixedTotal = Number(form.seaterSeats || 0) + Number(form.sleeperSeats || 0);
  const seatsOk = mixed
    ? Number(form.seaterSeats) >= 1 && Number(form.sleeperSeats) >= 1 && mixedTotal <= 60
    : Number(form.totalSeats) > 0;
  const canSave = !saving && form.operator && form.name.trim() && form.regNo.trim() && seatsOk;

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Buses</span><span>&gt;</span><strong>{id ? 'Edit Bus' : 'Add Bus'}</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Bus size={22} /></div>
          <div>
            <h1 className="page-title">{id ? 'Edit Bus' : 'Add New Bus'}</h1>
            <p className="page-subtitle">Bus details, seats, amenities and photo.</p>
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-outline" disabled={saving} onClick={() => navigate('/admin/buses')}>Cancel</button>
          <button className="btn btn-primary" disabled={!canSave} onClick={save}>
            {saving ? <Loader2 size={16} className="spin" /> : <CheckCircle2 size={16} />}
            <span>{saving ? 'Saving…' : 'Save Bus'}</span>
          </button>
        </div>
      </div>

      <ErrorBox>{error}</ErrorBox>
      {noOperators && (
        <ErrorBox>
          Pehle ek operator add karein — har bus kisi operator ki hoti hai.{' '}
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/admin/operators')}>Operators</button>
        </ErrorBox>
      )}

      <div className="split-grid-main">
        <div className="card">
          <div className="card-header"><div className="card-title">Bus Details</div></div>
          <div className="card-body form-grid">
            <div className="form-field">
              <label>Bus Name *</label>
              <input className="form-control" maxLength={100} placeholder="Volvo 9600 Multi-Axle" value={form.name} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="form-field">
              <label>Registration No. *</label>
              <input className="form-control" maxLength={20} placeholder="UP 16 AC 1123" value={form.regNo} onChange={(e) => set('regNo', e.target.value.toUpperCase())} />
            </div>
            <div className="form-field">
              <label>Operator *</label>
              <select className="form-control" value={form.operator} onChange={(e) => set('operator', e.target.value)}>
                {noOperators && <option value="">No operators</option>}
                {operators.map((o) => (
                  <option key={o._id} value={o._id} disabled={o.status === 'suspended'}>
                    {o.name}{o.status !== 'active' ? ` (${o.status})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>AC / Non-AC *</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {['AC', 'Non-AC'].map((a) => (
                  <button key={a} type="button" className={`pill-tab ${acOf(form.type) === a ? 'active' : ''}`} style={{ padding: '7px 16px' }}
                    onClick={() => set('type', typeOf(a, BUS_TYPES.includes(typeOf(a, kindOf(form.type))) ? kindOf(form.type) : 'Seater'))}>{a}</button>
                ))}
              </div>
            </div>
            <div className="form-field">
              <label>Bus me kya hai? *</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {KINDS.filter((k) => BUS_TYPES.includes(typeOf(acOf(form.type), k))).map((k) => (
                  <button key={k} type="button" className={`pill-tab ${kindOf(form.type) === k ? 'active' : ''}`} style={{ padding: '7px 12px', fontSize: 12.5 }}
                    onClick={() => set('type', typeOf(acOf(form.type), k))}>{KIND_TEXT[k]}</button>
                ))}
              </div>
            </div>
            {mixed ? (
              <>
                <div className="form-field">
                  <label>Seats * (neeche wala deck, 2 + 2)</label>
                  <input type="number" min={1} max={59} className="form-control" value={form.seaterSeats} onChange={(e) => set('seaterSeats', e.target.value)} />
                </div>
                <div className="form-field">
                  <label>Sleeper Berths * (upar wala deck, 2 + 1)</label>
                  <input type="number" min={1} max={59} className="form-control" value={form.sleeperSeats} onChange={(e) => set('sleeperSeats', e.target.value)} />
                  <div style={{ fontSize: 11.5, marginTop: 4, color: mixedTotal > 60 ? '#dc2626' : '#64748b' }}>
                    Total {mixedTotal} (max 60). Seat no. 1, 2, 3…, berth no. U1, U2…
                  </div>
                </div>
              </>
            ) : (
              <div className="form-field">
                <label>{kindOf(form.type) === 'Sleeper' ? 'Total Berths * (neeche + upar, 1–60)' : 'Total Seats * (1–60)'}</label>
                <input type="number" min={1} max={60} className="form-control" value={form.totalSeats} onChange={(e) => set('totalSeats', e.target.value)} />
              </div>
            )}
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label>Seat layout (customer ko aisa dikhega)</label>
              <DeckPreview type={form.type} seats={mixed ? Number(form.seaterSeats) || 0 : Number(form.totalSeats) || 0} berths={mixed ? Number(form.sleeperSeats) || 0 : 0} />
            </div>
            <div className="form-field">
              <label>Status</label>
              <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}>
                <option value="active">Active</option>
                <option value="maintenance">Under maintenance</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="form-field">
              <label>Model</label>
              <input className="form-control" maxLength={60} value={form.model} onChange={(e) => set('model', e.target.value)} />
            </div>
            <div className="form-field">
              <label>Manufacture Year</label>
              <input type="number" className="form-control" value={form.year} onChange={(e) => set('year', e.target.value)} />
            </div>
            <div className="form-field">
              <label>Color</label>
              <input className="form-control" maxLength={40} value={form.color} onChange={(e) => set('color', e.target.value)} />
            </div>
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label>Description</label>
              <textarea className="form-control" rows={3} maxLength={500} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ overflow: 'hidden' }}>
            <div style={{ background: '#071b4d', padding: 10, position: 'relative' }}>
              {preview ? (
                <img src={preview} alt="Bus" style={{ width: '100%', height: 170, objectFit: 'cover', display: 'block', borderRadius: 10 }} />
              ) : (
                <div style={{ height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', gap: 8, fontSize: 13 }}>
                  <ImageOff size={18} /> No photo
                </div>
              )}
              <div style={{ position: 'absolute', right: 16, bottom: 16, display: 'flex', gap: 6 }}>
                {preview && (
                  <button type="button" className="btn btn-sm btn-danger-outline" onClick={removeImage}>Remove</button>
                )}
                <label className="btn btn-sm btn-outline" style={{ cursor: 'pointer' }}>
                  <Camera size={14} />
                  <span>{preview ? 'Change' : 'Add photo'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickImage} />
                </label>
              </div>
            </div>
            <div className="card-body">
              <div style={{ fontWeight: 700, fontSize: 15 }}>{form.name || 'New bus'}</div>
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                {form.regNo || '—'} • {operators.find((o) => o._id === form.operator)?.name || '—'}
              </div>
              {pendingFile && <div style={{ fontSize: 11.5, color: '#d97706', marginTop: 6 }}>Photo save karte waqt upload hogi.</div>}
            </div>
          </div>

          <div className="card">
            <div className="card-header"><div className="card-title">Amenities</div></div>
            <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {AMENITIES.map((am) => (
                <label key={am} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.amenities.includes(am)} onChange={() => toggleAmenity(am)} />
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

/* ====================== TYPES & AMENITIES (read-only usage) ====================== */
function useBusMeta() {
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    busesApi.meta().then((r) => setMeta(r.data)).catch((e) => setError(e.message));
  }, []);
  return { meta, error };
}

function BusTypes() {
  const { meta, error } = useBusMeta();
  const types = meta?.types || [];
  return (
    <div>
      <div className="breadcrumb-row"><span>Buses</span><span>&gt;</span><strong>Bus Types</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Layers size={22} /></div>
          <div>
            <h1 className="page-title">Bus Types</h1>
            <p className="page-subtitle">Supported bus types and how many buses use each. Bus ka type bus edit karke badlein.</p>
          </div>
        </div>
      </div>
      <ErrorBox>{error}</ErrorBox>
      <div className="kpi-grid">
        <StatCard label="Bus Types" value={types.length} tone="blue" icon={Layers} />
        <StatCard label="Types in Use" value={types.filter((t) => t.buses).length} tone="green" icon={CheckCircle2} />
        <StatCard label="Buses (All Types)" value={meta?.totalBuses ?? '—'} tone="purple" icon={Bus} />
      </div>
      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>#</th><th>Bus Type</th><th>Description</th><th>Typical Layout</th><th>Buses</th><th>Active</th><th>Total Seats</th></tr></thead>
            <tbody>
              {!meta && <EmptyRow colSpan={7} loading={!error}>—</EmptyRow>}
              {types.map((t, i) => {
                const info = TYPE_INFO[t.name] || { accent: '#2563eb' };
                return (
                  <tr key={t.name}>
                    <td>{i + 1}</td>
                    <td><span className="status-badge" style={{ background: `${info.accent}18`, color: info.accent, fontWeight: 700 }}>{t.name}</span></td>
                    <td style={{ maxWidth: 360, color: '#475569' }}>{info.description}</td>
                    <td><strong>{info.config}</strong></td>
                    <td><span className="status-badge badge-info">{t.buses}</span></td>
                    <td>{t.activeBuses}</td>
                    <td>{t.seats}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Amenities() {
  const { meta, error } = useBusMeta();
  const list = meta?.amenities || [];
  return (
    <div>
      <div className="breadcrumb-row"><span>Buses</span><span>&gt;</span><strong>Amenities</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Sparkles size={22} /></div>
          <div>
            <h1 className="page-title">Amenities</h1>
            <p className="page-subtitle">Supported onboard amenities and how many buses offer each. Bus edit karke amenities select karein.</p>
          </div>
        </div>
      </div>
      <ErrorBox>{error}</ErrorBox>
      <div className="kpi-grid">
        <StatCard label="Amenities" value={list.length} tone="blue" icon={Sparkles} />
        <StatCard label="Offered by ≥1 Bus" value={list.filter((a) => a.buses).length} tone="green" icon={CheckCircle2} />
        <StatCard label="Total Buses" value={meta?.totalBuses ?? '—'} tone="purple" icon={Bus} />
      </div>
      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>#</th><th>Amenity</th><th>Buses offering it</th><th>Share of fleet</th></tr></thead>
            <tbody>
              {!meta && <EmptyRow colSpan={4} loading={!error}>—</EmptyRow>}
              {list.map((a, i) => (
                <tr key={a.name}>
                  <td>{i + 1}</td>
                  <td><strong>{a.name}</strong></td>
                  <td><span className="status-badge badge-info">{a.buses}</span></td>
                  <td>{meta.totalBuses ? `${Math.round((a.buses / meta.totalBuses) * 100)}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================ LIST ============================ */
function BusList() {
  const { notify } = useAdminData();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const list = useServerList(busesApi.list, { filters: { status: statusFilter, type: typeFilter } });
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const s = list.summary || { total: 0, active: 0, maintenance: 0, inactive: 0 };

  const remove = async (b) => {
    if (!window.confirm(`Bus ${b.regNo} ko delete karein? Ye wapas nahi hoga.`)) return;
    setBusyId(b._id);
    setActionError('');
    try {
      await busesApi.remove(b._id);
      notify(`Bus ${b.regNo} deleted`);
      list.reload();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="breadcrumb-row"><span>Buses</span><span>&gt;</span><strong>All Buses</strong></div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Bus size={22} /></div>
          <div>
            <h1 className="page-title">Bus Management</h1>
            <p className="page-subtitle">Registered fleet, seats and operators.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/admin/buses/editor')}>
          <Plus size={16} />
          <span>Add New Bus</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Buses" value={s.total} tone="blue" icon={Bus} />
        <StatCard label="Active Buses" value={s.active} tone="green" icon={CheckCircle2} />
        <StatCard label="Under Maintenance" value={s.maintenance} tone="amber" icon={Wrench} />
        <StatCard label="Inactive Buses" value={s.inactive} tone="red" icon={XCircle} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search by bus name, registration no. or model..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All Types</option>
          {BUS_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="maintenance">Maintenance</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <ErrorBox>{list.error || actionError}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Bus Details</th>
                <th>Registration No.</th>
                <th>Operator</th>
                <th>Bus Type</th>
                <th>Seats</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.items.length === 0 && (
                <EmptyRow colSpan={7} loading={list.loading}>
                  {list.search || statusFilter || typeFilter ? 'Koi bus nahi mili.' : 'Abhi koi bus nahi hai. "Add New Bus" se pehli bus jodein.'}
                </EmptyRow>
              )}
              {list.items.map((b) => (
                <tr key={b._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {b.imageUrl ? (
                        <img src={b.imageUrl} alt="" style={{ width: 46, height: 32, objectFit: 'cover', borderRadius: 6 }} />
                      ) : (
                        <div style={{ width: 46, height: 32, borderRadius: 6, background: '#eef2f7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bus size={15} color="#94a3b8" /></div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700 }}>{b.name}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{(b.amenities || []).slice(0, 3).join(', ') || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td><strong style={{ color: '#1458e8' }}>{b.regNo}</strong></td>
                  <td>
                    {b.operator?.name || '—'}
                    {b.operator && b.operator.status !== 'active' && <div style={{ fontSize: 11, color: '#d97706' }}>operator {b.operator.status}</div>}
                  </td>
                  <td>{b.type}</td>
                  <td><strong>{b.totalSeats}</strong>{isMixedType(b.type) && <div style={{ fontSize: 11, color: "#64748b" }}>{b.totalSeats - (b.sleeperSeats || 0)} seats + {b.sleeperSeats} berths</div>}</td>
                  <td><StatusBadge status={cap(b.status)} /></td>
                  <td>
                    <div className="action-btn-group">
                      {busyId === b._id ? <Loader2 size={15} className="spin" /> : (
                        <>
                          <button className="tbl-icon-btn" title="Edit Bus" onClick={() => navigate(`/admin/buses/editor?id=${b._id}`)}>
                            <Pencil size={14} />
                          </button>
                          <button className="tbl-icon-btn danger" title="Delete" onClick={() => remove(b)}>
                            <Trash2 size={14} />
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
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>
    </div>
  );
}

export default function Buses({ mode = 'list' }) {
  if (mode === 'editor') return <BusEditor />;
  if (mode === 'types') return <BusTypes />;
  if (mode === 'amenities') return <Amenities />;
  return <BusList />;
}
