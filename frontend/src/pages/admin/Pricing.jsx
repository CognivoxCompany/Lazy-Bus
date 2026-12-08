import React, { useEffect, useState } from 'react';
import { IndianRupee, Tag, Search, Plus, Pencil, Trash2, Loader2, Zap, Percent, CheckCircle2, Clock, PauseCircle, History } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { fareRulesApi, pricingApi, routesApi, operatorsApi, busesApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';
import { todayIST, fmtDate, fmtDateTime, to12h, personName } from '../../components/admin/BookingParts';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const CATEGORIES = [['weekend', 'Weekend'], ['festival', 'Festival'], ['seasonal', 'Seasonal'], ['route', 'Route special'], ['discount', 'Discount'], ['other', 'Other']];
const catLabel = (c) => CATEGORIES.find(([k]) => k === c)?.[1] || c;
const adjLabel = (r) => (r.adjustType === 'percent' ? `${r.adjustValue > 0 ? '+' : ''}${r.adjustValue}%` : `${r.adjustValue > 0 ? '+' : '−'}₹${Math.abs(r.adjustValue)}`);
const STATE_BADGE = { live: ['badge-success', 'Live'], upcoming: ['badge-info', 'Upcoming'], expired: ['badge-neutral', 'Expired'], inactive: ['badge-neutral', 'Inactive'] };

function Header({ crumb, title, sub, icon: Icon, action }) {
  return (
    <>
      <div className="breadcrumb-row"><span>Pricing &amp; Fares</span><span>&gt;</span><strong>{crumb}</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Icon size={22} /></div>
          <div><h1 className="page-title">{title}</h1><p className="page-subtitle">{sub}</p></div>
        </div>
        {action}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Ticket pricing: preview per schedule + dynamic surge + bulk change  */
/* ------------------------------------------------------------------ */

function DynamicCard({ notify }) {
  const [d, setD] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { pricingApi.getDynamic().then((r) => setD(r.data.dynamicPricing)).catch((e) => setError(e.message)); }, []);

  const save = async (next) => {
    setSaving(true);
    setError('');
    try {
      const r = await pricingApi.setDynamic({ enabled: next.enabled, tiers: next.tiers.map((t) => ({ occupancy: Number(t.occupancy), percent: Number(t.percent) })) });
      setD(r.data.dynamicPricing);
      notify(`Dynamic surge ${r.data.dynamicPricing.enabled ? 'ON' : 'OFF'} — saved`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const setTier = (i, k, v) => setD((x) => ({ ...x, tiers: x.tiers.map((t, j) => (j === i ? { ...t, [k]: v } : t)) }));

  return (
    <div className="card" style={{ alignSelf: 'start' }}>
      <div className="card-header">
        <div className="card-title"><Zap size={16} style={{ verticalAlign: 'middle' }} /> Dynamic Surge</div>
        {d && (
          <button className={`btn btn-sm ${d.enabled ? 'btn-success' : 'btn-outline'}`} disabled={saving} onClick={() => save({ ...d, enabled: !d.enabled })}>
            {d.enabled ? 'ON' : 'OFF'}
          </button>
        )}
      </div>
      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
        <div style={{ color: '#64748b' }}>Bus jitni bharti hai, kiraya utna badhta hai. Fare rule ke baad lagta hai, phir ₹10 par round.</div>
        {!d ? <Loader2 size={16} className="spin" /> : (
          <>
            {d.tiers.map((t, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr auto', gap: 6, alignItems: 'center' }}>
                <input type="number" min={1} max={100} className="form-control" value={t.occupancy} onChange={(e) => setTier(i, 'occupancy', e.target.value)} />
                <span>% full →</span>
                <input type="number" min={0} max={100} className="form-control" value={t.percent} onChange={(e) => setTier(i, 'percent', e.target.value)} />
                <button className="tbl-icon-btn danger" title="Remove" onClick={() => setD((x) => ({ ...x, tiers: x.tiers.filter((_, j) => j !== i) }))}><Trash2 size={13} /></button>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8 }}>
              {d.tiers.length < 5 && <button className="btn btn-outline btn-sm" onClick={() => setD((x) => ({ ...x, tiers: [...x.tiers, { occupancy: 95, percent: 15 }] }))}><Plus size={13} /> Tier</button>}
              <button className="btn btn-primary btn-sm" disabled={saving} onClick={() => save(d)}>{saving && <Loader2 size={13} className="spin" />} Save tiers</button>
            </div>
          </>
        )}
        <ErrorBox>{error}</ErrorBox>
      </div>
    </div>
  );
}

function BulkAdjust({ onDone, notify }) {
  const [routes, setRoutes] = useState([]);
  const [operators, setOperators] = useState([]);
  const [route, setRoute] = useState('');
  const [operator, setOperator] = useState('');
  const [percent, setPercent] = useState('');
  const [dry, setDry] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    routesApi.list({ limit: 100 }).then((r) => setRoutes(r.data.items)).catch(() => {});
    operatorsApi.list({ limit: 100 }).then((r) => setOperators(r.data.items)).catch(() => {});
  }, []);
  useEffect(() => setDry(null), [route, operator, percent]);

  const run = async (dryRun) => {
    setBusy(true);
    setError('');
    try {
      const body = { percent: Number(percent), dryRun, ...(route && { route }), ...(operator && { operator }) };
      const r = await pricingApi.bulkAdjust(body);
      if (dryRun) setDry(r.data);
      else { notify(`Base fare updated on ${r.data.changed} schedule(s)`); setDry(null); setPercent(''); onDone(); }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const p = Number(percent);
  const valid = percent !== '' && p !== 0 && p >= -50 && p <= 100;

  return (
    <div className="card" style={{ alignSelf: 'start' }}>
      <div className="card-header"><div className="card-title"><Percent size={16} style={{ verticalAlign: 'middle' }} /> Change Base Fares</div></div>
      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
        <div className="form-field"><label>Route</label>
          <select className="form-control" value={route} onChange={(e) => setRoute(e.target.value)}>
            <option value="">All routes</option>
            {routes.map((r) => <option key={r._id} value={r._id}>{r.fromCity} → {r.toCity} ({r.code})</option>)}
          </select>
        </div>
        <div className="form-field"><label>Operator</label>
          <select className="form-control" value={operator} onChange={(e) => setOperator(e.target.value)}>
            <option value="">All operators</option>
            {operators.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </select>
        </div>
        <div className="form-field"><label>Change (%) — −50 to +100</label>
          <input type="number" min={-50} max={100} className="form-control" placeholder="e.g. 5 or -10" value={percent} onChange={(e) => setPercent(e.target.value)} />
        </div>
        <button className="btn btn-outline btn-sm" disabled={!valid || busy} onClick={() => run(true)}>{busy && !dry && <Loader2 size={13} className="spin" />} Preview change</button>
        {dry && (
          <div style={{ padding: 10, borderRadius: 10, background: '#f1f5f9' }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>{dry.changed} of {dry.matched} schedule(s) will change</div>
            {dry.preview.slice(0, 6).map((x) => <div key={x.scheduleId} style={{ fontSize: 12 }}>{x.label}: {formatINR(x.oldValue)} → <strong>{formatINR(x.newValue)}</strong></div>)}
            {dry.preview.length > 6 && <div style={{ fontSize: 12, color: '#64748b' }}>…aur {dry.changed - 6}</div>}
            {dry.changed > 0 && <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={busy} onClick={() => run(false)}>{busy && <Loader2 size={13} className="spin" />} Apply to {dry.changed}</button>}
          </div>
        )}
        <ErrorBox>{error}</ErrorBox>
      </div>
    </div>
  );
}

function TicketPricing() {
  const { notify } = useAdminData();
  const [date, setDate] = useState(todayIST());
  const list = useServerList(pricingApi.preview, { filters: { date } });

  return (
    <div>
      <Header crumb="Ticket Pricing" title="Ticket Pricing" icon={IndianRupee}
        sub="Har schedule ka base fare, us din kaunsa rule laga, kitni bus bhari, aur aakhri kiraya per seat." />
      <ErrorBox>{list.error}</ErrorBox>
      <div className="split-grid-main">
        <div className="card">
          <div className="card-body" style={{ paddingBottom: 10, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="filter-input-wrap" style={{ flex: 1, minWidth: 200 }}>
              <Search size={16} color="#64748b" />
              <input placeholder="Search route code, city or operator..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
            </div>
            <input type="date" className="filter-select" title="Travel date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Route</th><th>Operator &amp; Bus</th><th>Base Fare</th><th>Rule ({fmtDate(date)})</th><th>Occupancy / Surge</th><th>Final Fare</th></tr></thead>
              <tbody>
                {list.items.length === 0 && <EmptyRow colSpan={6} loading={list.loading}>{list.search ? 'Koi schedule nahi mila.' : 'Abhi koi active schedule nahi hai.'}</EmptyRow>}
                {list.items.map((x) => (
                  <tr key={x.scheduleId} style={{ opacity: x.runs ? 1 : 0.55 }}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{x.route.fromCity} → {x.route.toCity}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{x.route.code} • {to12h(x.departureTime)}{!x.runs && ' • does not run this day'}</div>
                    </td>
                    <td><div style={{ fontWeight: 600 }}>{x.operator.name}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{x.bus.regNo} • {x.bus.type}</div></td>
                    <td>{formatINR(x.baseFare)}</td>
                    <td style={{ fontSize: 12.5 }}>{x.rule ? <><strong>{x.rule.name}</strong><div style={{ color: '#64748b' }}>{adjLabel(x.rule)}</div></> : <span style={{ color: '#94a3b8' }}>—</span>}</td>
                    <td style={{ fontSize: 12.5 }}>{x.booked}/{x.bus.totalSeats} ({x.occupancy}%){x.surgePercent > 0 && <div style={{ color: '#d97706', fontWeight: 700 }}>+{x.surgePercent}% surge</div>}</td>
                    <td><strong style={{ fontSize: 14, color: x.seatFare > x.baseFare ? '#d97706' : x.seatFare < x.baseFare ? '#16a34a' : '#0f172a' }}>{formatINR(x.seatFare)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager pagination={list.pagination} onPage={list.setPage} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <DynamicCard notify={notify} />
          <BulkAdjust onDone={list.reload} notify={notify} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Fare rules                                                          */
/* ------------------------------------------------------------------ */

const EMPTY_RULE = { name: '', category: 'weekend', route: '', operator: '', busTypes: [], days: [], dateFrom: '', dateTo: '', adjustType: 'percent', adjustValue: '', priority: 10, status: 'active', notes: '' };

function RuleForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [routes, setRoutes] = useState([]);
  const [operators, setOperators] = useState([]);
  const [types, setTypes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k, v) => setForm((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));

  useEffect(() => {
    routesApi.list({ limit: 100 }).then((r) => setRoutes(r.data.items)).catch(() => {});
    operatorsApi.list({ limit: 100 }).then((r) => setOperators(r.data.items)).catch(() => {});
    busesApi.meta().then((r) => setTypes(r.data.types.map((t) => t.name || t))).catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    setError('');
    const body = {
      name: form.name.trim(), category: form.category, route: form.route || null, operator: form.operator || null,
      busTypes: form.busTypes, days: form.days, dateFrom: form.dateFrom || null, dateTo: form.dateTo || null,
      adjustType: form.adjustType, adjustValue: Number(form.adjustValue), priority: Number(form.priority), status: form.status, notes: form.notes.trim(),
    };
    try {
      const r = form._id ? await fareRulesApi.update(form._id, body) : await fareRulesApi.create(body);
      onSaved(r.data.item);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const v = Number(form.adjustValue);
  const canSave = !saving && form.name.trim().length >= 2 && form.adjustValue !== '' && v !== 0;
  const example = form.adjustValue !== '' && v !== 0 ? Math.max(10, Math.round((form.adjustType === 'percent' ? 800 * (1 + v / 100) : 800 + v) / 10) * 10) : null;

  return (
    <Modal open onClose={() => !saving && onClose()} title={form._id ? 'Edit Fare Rule' : 'Add New Fare Rule'}
      subtitle="Khali conditions = sab par lagega. Ek trip par sirf sabse zyada priority wala rule lagta hai." maxWidth={680}
      footer={<><button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!canSave} onClick={save}>{saving && <Loader2 size={15} className="spin" />} {form._id ? 'Save Changes' : 'Create Rule'}</button></>}>
      <div className="form-grid">
        <div className="form-field"><label>Rule Name *</label><input className="form-control" maxLength={80} placeholder="e.g. Diwali Surge" value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div className="form-field"><label>Category</label>
          <select className="form-control" value={form.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        <div className="form-field"><label>Change type</label>
          <select className="form-control" value={form.adjustType} onChange={(e) => set('adjustType', e.target.value)}>
            <option value="percent">Percent (%)</option><option value="flat">Flat (₹ per seat)</option>
          </select>
        </div>
        <div className="form-field"><label>Change * (minus = discount)</label>
          <input type="number" className="form-control" placeholder={form.adjustType === 'percent' ? 'e.g. 15 or -10' : 'e.g. 100 or -50'} value={form.adjustValue} onChange={(e) => set('adjustValue', e.target.value)} />
          {example && <span style={{ fontSize: 11.5, color: '#64748b' }}>₹800 ka kiraya → ₹{example}</span>}
        </div>
        <div className="form-field"><label>Route</label>
          <select className="form-control" value={form.route} onChange={(e) => set('route', e.target.value)}>
            <option value="">All routes</option>{routes.map((r) => <option key={r._id} value={r._id}>{r.fromCity} → {r.toCity} ({r.code})</option>)}
          </select>
        </div>
        <div className="form-field"><label>Operator</label>
          <select className="form-control" value={form.operator} onChange={(e) => set('operator', e.target.value)}>
            <option value="">All operators</option>{operators.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </select>
        </div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Bus types (none = all)</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {types.map((t) => <button key={t} type="button" className={`pill-tab ${form.busTypes.includes(t) ? 'active' : ''}`} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => toggle('busTypes', t)}>{t}</button>)}
          </div>
        </div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Days (none = every day)</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {DAYS.map((d, i) => <button key={d} type="button" className={`pill-tab ${form.days.includes(i) ? 'active' : ''}`} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => toggle('days', i)}>{d}</button>)}
            <button type="button" className="btn btn-outline btn-sm" onClick={() => set('days', [0, 5, 6])}>Weekend (Fri–Sun)</button>
          </div>
        </div>
        <div className="form-field"><label>Travel date from</label><input type="date" className="form-control" value={form.dateFrom} onChange={(e) => set('dateFrom', e.target.value)} /></div>
        <div className="form-field"><label>Travel date to</label><input type="date" className="form-control" value={form.dateTo} min={form.dateFrom || undefined} onChange={(e) => set('dateTo', e.target.value)} /></div>
        <div className="form-field"><label>Priority (0–100, higher wins)</label><input type="number" min={0} max={100} className="form-control" value={form.priority} onChange={(e) => set('priority', e.target.value)} /></div>
        <div className="form-field"><label>Status</label>
          <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Notes</label><input className="form-control" maxLength={300} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></div>
      </div>
      {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
    </Modal>
  );
}

function FareRules() {
  const { notify } = useAdminData();
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const list = useServerList(fareRulesApi.list, { filters: { status, category } });
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const s = list.summary || {};

  const act = async (r, fn, msg) => {
    setBusyId(r._id);
    setActionError('');
    try { await fn(); notify(msg); list.reload(); } catch (e) { setActionError(e.message); } finally { setBusyId(null); }
  };
  const toForm = (r) => ({
    ...EMPTY_RULE, ...r, route: r.route?._id || '', operator: r.operator?._id || '', dateFrom: r.dateFrom || '', dateTo: r.dateTo || '', notes: r.notes || '',
  });
  const conditions = (r) => [
    r.route ? r.route.code : null, r.operator ? r.operator.name : null, r.busTypes.length ? r.busTypes.join(', ') : null,
    r.days.length ? r.days.map((d) => DAYS[d]).join(', ') : null,
    r.dateFrom || r.dateTo ? `${r.dateFrom ? fmtDate(r.dateFrom) : '…'} – ${r.dateTo ? fmtDate(r.dateTo) : '…'}` : null,
  ].filter(Boolean);

  return (
    <div>
      <Header crumb="Fare Rules" title="Fare Rules Management" icon={Tag}
        sub="Weekend, festival, season ya route ke hisaab se kiraya badhana/ghatana. Ek trip par ek hi rule lagta hai."
        action={<button className="btn btn-primary" onClick={() => setEditing(EMPTY_RULE)}><Plus size={16} /><span>Add Fare Rule</span></button>} />

      <div className="kpi-grid">
        <StatCard label="Total Rules" value={s.total ?? '—'} tone="blue" icon={Tag} />
        <StatCard label="Live Now" value={s.live ?? '—'} tone="green" icon={CheckCircle2} />
        <StatCard label="Upcoming" value={s.upcoming ?? '—'} tone="purple" icon={Clock} />
        <StatCard label="Expired / Inactive" value={(s.expired || 0) + (s.inactive || 0)} tone="amber" icon={PauseCircle} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap"><Search size={16} color="#64748b" /><input placeholder="Search rule name or notes..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
        <select className="filter-select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>{CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
      </div>

      <ErrorBox>{list.error || actionError}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Rule</th><th>Applies to</th><th>Change</th><th>Priority</th><th>State</th><th>Actions</th></tr></thead>
            <tbody>
              {list.items.length === 0 && <EmptyRow colSpan={6} loading={list.loading}>{list.search || status || category ? 'Koi rule nahi mila.' : 'Abhi koi fare rule nahi hai. Sab trips par schedule ka base fare lagta hai.'}</EmptyRow>}
              {list.items.map((r) => (
                <tr key={r._id}>
                  <td><div style={{ fontWeight: 700 }}>{r.name}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{catLabel(r.category)}{r.notes ? ` • ${r.notes}` : ''}</div></td>
                  <td style={{ fontSize: 12.5 }}>{conditions(r).length ? conditions(r).map((c) => <div key={c}>{c}</div>) : <span style={{ color: '#64748b' }}>All trips</span>}</td>
                  <td><strong style={{ color: r.adjustValue > 0 ? '#d97706' : '#16a34a' }}>{adjLabel(r)}</strong></td>
                  <td>{r.priority}</td>
                  <td><span className={`status-badge ${STATE_BADGE[r.state]?.[0]}`}>{STATE_BADGE[r.state]?.[1]}</span></td>
                  <td>
                    <div className="action-btn-group">
                      {busyId === r._id ? <Loader2 size={15} className="spin" /> : (
                        <>
                          <button className="tbl-icon-btn" title={r.status === 'active' ? 'Deactivate' : 'Activate'}
                            onClick={() => act(r, () => fareRulesApi.update(r._id, { status: r.status === 'active' ? 'inactive' : 'active' }), `${r.name} ${r.status === 'active' ? 'deactivated' : 'activated'}`)}>
                            {r.status === 'active' ? <PauseCircle size={14} /> : <CheckCircle2 size={14} />}
                          </button>
                          <button className="tbl-icon-btn" title="Edit" onClick={() => setEditing(toForm(r))}><Pencil size={14} /></button>
                          <button className="tbl-icon-btn danger" title="Delete" onClick={() => window.confirm(`"${r.name}" delete karein?`) && act(r, () => fareRulesApi.remove(r._id), `${r.name} deleted`)}><Trash2 size={14} /></button>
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

      {editing && <RuleForm initial={editing} onClose={() => setEditing(null)} onSaved={(item) => { notify(editing._id ? `${item.name} updated` : `${item.name} created`); setEditing(null); list.reload(); }} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* History                                                             */
/* ------------------------------------------------------------------ */

const KINDS = [['', 'All'], ['base_fare', 'Base fare'], ['bulk', 'Bulk change'], ['rule_created', 'Rule added'], ['rule_updated', 'Rule edited'], ['rule_deleted', 'Rule deleted'], ['dynamic', 'Surge settings']];

function PriceHistory() {
  const [kind, setKind] = useState('');
  const list = useServerList(pricingApi.history, { filters: { kind } });
  return (
    <div>
      <Header crumb="Price Update History" title="Price Update History" icon={History} sub="Kiraye se judi har tabdeeli — kisne, kab, kya badla." />
      <div className="filter-bar">
        <div className="filter-input-wrap"><Search size={16} color="#64748b" /><input placeholder="Search route code, operator, rule name..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
        <select className="filter-select" value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      <ErrorBox>{list.error}</ErrorBox>
      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>When</th><th>Type</th><th>What</th><th>Change</th><th>Old → New</th><th>By</th></tr></thead>
            <tbody>
              {list.items.length === 0 && <EmptyRow colSpan={6} loading={list.loading}>{list.search || kind ? 'Kuch nahi mila.' : 'Abhi tak kiraye me koi badlav nahi hua.'}</EmptyRow>}
              {list.items.map((x) => (
                <tr key={x._id}>
                  <td style={{ fontSize: 12.5 }}>{fmtDateTime(x.createdAt)}</td>
                  <td><span className="status-badge badge-info">{KINDS.find(([k]) => k === x.kind)?.[1] || x.kind}</span></td>
                  <td><div style={{ fontWeight: 600 }}>{x.label}</div>{x.route && <div style={{ fontSize: 11.5, color: '#64748b' }}>{x.route.fromCity} → {x.route.toCity}</div>}</td>
                  <td style={{ fontSize: 12.5 }}>{x.summary}</td>
                  <td>{x.oldValue !== undefined && x.oldValue !== null ? <>{formatINR(x.oldValue)} → <strong>{formatINR(x.newValue)}</strong></> : '—'}</td>
                  <td style={{ fontSize: 12 }}>{personName(x.by)}</td>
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

export default function Pricing({ mode = 'pricing' }) {
  if (mode === 'rules') return <FareRules />;
  if (mode === 'history') return <PriceHistory />;
  return <TicketPricing />;
}

