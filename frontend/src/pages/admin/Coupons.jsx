import React, { useEffect, useState } from 'react';
import { Tag, Plus, Search, CheckCircle2, Users, Percent, Trash2, BarChart3, Pencil, PauseCircle, Loader2, IndianRupee } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Modal } from '../../components/common/Modal';
import { AreaTrendChart, DonutChart } from '../../components/admin/Charts';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { couponsApi, routesApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';
import { PAYMENT_METHODS, methodLabel, todayIST, fmtDate } from '../../components/admin/BookingParts';

const CATEGORIES = [['general', 'General'], ['new_user', 'New User'], ['festival', 'Festival'], ['seasonal', 'Seasonal'], ['payment', 'Payment'], ['route', 'Route']];
const CAT_COLORS = { general: '#16a34a', new_user: '#1458e8', festival: '#ec4899', seasonal: '#7c3aed', payment: '#f59e0b', route: '#0891b2' };
const catLabel = (c) => CATEGORIES.find(([k]) => k === c)?.[1] || c;
const STATE_BADGE = {
  live: ['badge-success', 'Live'], upcoming: ['badge-info', 'Upcoming'], expired: ['badge-neutral', 'Expired'],
  inactive: ['badge-neutral', 'Inactive'], exhausted: ['badge-warning', 'Limit reached'],
};
export const discountLabel = (c) => (c.discountType === 'percent'
  ? `${c.discountValue}% OFF${c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ''}`
  : `₹${c.discountValue} OFF`);

const EMPTY = {
  code: '', name: '', description: '', category: 'general', discountType: 'percent', discountValue: '', maxDiscount: '', minBookingAmount: '',
  validFrom: '', validTo: '', usageLimit: '', perUserLimit: '', newUsersOnly: false, routes: [], paymentMethods: [], status: 'active',
};

function Header({ crumb, title, sub, icon: Icon, action }) {
  return (
    <>
      <div className="breadcrumb-row"><span>Coupons &amp; Offers</span><span>&gt;</span><strong>{crumb}</strong></div>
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

function CouponForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [routes, setRoutes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k, v) => setForm((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));
  useEffect(() => { routesApi.list({ limit: 100 }).then((r) => setRoutes(r.data.items)).catch(() => {}); }, []);

  const num = (v) => (v === '' || v === null || v === undefined ? 0 : Number(v));
  const save = async () => {
    setSaving(true);
    setError('');
    const body = {
      code: form.code.trim().toUpperCase(), name: form.name.trim(), description: form.description.trim(), category: form.category,
      discountType: form.discountType, discountValue: Number(form.discountValue),
      maxDiscount: form.discountType === 'percent' ? num(form.maxDiscount) : 0, minBookingAmount: num(form.minBookingAmount),
      validFrom: form.validFrom || null, validTo: form.validTo || null,
      usageLimit: num(form.usageLimit), perUserLimit: num(form.perUserLimit), newUsersOnly: form.newUsersOnly,
      routes: form.routes, paymentMethods: form.paymentMethods, status: form.status,
    };
    try {
      const r = form._id ? await couponsApi.update(form._id, body) : await couponsApi.create(body);
      onSaved(r.data.item);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const v = Number(form.discountValue);
  const canSave = !saving && /^[A-Za-z0-9]{3,20}$/.test(form.code.trim()) && form.name.trim().length >= 2 && v > 0;
  const example = v > 0 ? Math.floor(Math.min(1000, form.discountType === 'percent' ? Math.min(1000 * v / 100, num(form.maxDiscount) || Infinity) : v)) : null;
  const used = form.stats?.uses > 0;

  return (
    <Modal open onClose={() => !saving && onClose()} title={form._id ? `Edit Coupon ${initial.code}` : 'Create New Coupon'}
      subtitle="Discount seat total par lagta hai. Khali condition = koi rok nahi. 0 limit = unlimited." maxWidth={680}
      footer={<><button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!canSave} onClick={save}>{saving && <Loader2 size={15} className="spin" />} {form._id ? 'Save Changes' : 'Publish Coupon'}</button></>}>
      <div className="form-grid">
        <div className="form-field"><label>Coupon Code *</label>
          <input className="form-control" maxLength={20} placeholder="LAZY100" value={form.code} disabled={used}
            onChange={(e) => set('code', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
          {used && <span style={{ fontSize: 11.5, color: '#64748b' }}>Bookings par use ho chuka hai, code nahi badal sakte.</span>}
        </div>
        <div className="form-field"><label>Offer Name *</label><input className="form-control" maxLength={80} placeholder="Winter Flash Deal" value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div className="form-field"><label>Discount type</label>
          <select className="form-control" value={form.discountType} onChange={(e) => set('discountType', e.target.value)}>
            <option value="percent">Percent (%)</option><option value="flat">Flat (₹)</option>
          </select>
        </div>
        <div className="form-field"><label>Discount *</label>
          <input type="number" min={1} className="form-control" placeholder={form.discountType === 'percent' ? 'e.g. 15' : 'e.g. 100'} value={form.discountValue} onChange={(e) => set('discountValue', e.target.value)} />
          {example !== null && <span style={{ fontSize: 11.5, color: '#64748b' }}>₹1,000 ki booking par ₹{example} off</span>}
        </div>
        {form.discountType === 'percent' && (
          <div className="form-field"><label>Max discount (₹, 0 = no cap)</label><input type="number" min={0} className="form-control" value={form.maxDiscount} onChange={(e) => set('maxDiscount', e.target.value)} /></div>
        )}
        <div className="form-field"><label>Min booking amount (₹)</label><input type="number" min={0} className="form-control" value={form.minBookingAmount} onChange={(e) => set('minBookingAmount', e.target.value)} /></div>
        <div className="form-field"><label>Category</label>
          <select className="form-control" value={form.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        <div className="form-field"><label>Status</label>
          <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
        <div className="form-field"><label>Valid from</label><input type="date" className="form-control" value={form.validFrom} onChange={(e) => set('validFrom', e.target.value)} /></div>
        <div className="form-field"><label>Valid to</label><input type="date" className="form-control" value={form.validTo} min={form.validFrom || undefined} onChange={(e) => set('validTo', e.target.value)} /></div>
        <div className="form-field"><label>Total uses (0 = unlimited)</label><input type="number" min={0} className="form-control" value={form.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} /></div>
        <div className="form-field"><label>Uses per customer (0 = unlimited)</label><input type="number" min={0} className="form-control" value={form.perUserLimit} onChange={(e) => set('perUserLimit', e.target.value)} /></div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.newUsersOnly} onChange={(e) => set('newUsersOnly', e.target.checked)} /> Sirf first-time customers (jis phone se pehle koi booking nahi)
          </label>
        </div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Payment methods (none = all)</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {PAYMENT_METHODS.map(([k, l]) => <button key={k} type="button" className={`pill-tab ${form.paymentMethods.includes(k) ? 'active' : ''}`} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => toggle('paymentMethods', k)}>{l}</button>)}
          </div>
        </div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Routes (none = all routes)</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', maxHeight: 120, overflowY: 'auto' }}>
            {routes.map((r) => <button key={r._id} type="button" className={`pill-tab ${form.routes.includes(r._id) ? 'active' : ''}`} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => toggle('routes', r._id)}>{r.fromCity} → {r.toCity}</button>)}
            {!routes.length && <span style={{ fontSize: 12, color: '#64748b' }}>Koi route nahi.</span>}
          </div>
        </div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Description</label><input className="form-control" maxLength={300} value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
      </div>
      {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
    </Modal>
  );
}

function CouponList() {
  const { notify } = useAdminData();
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const list = useServerList(couponsApi.list, { filters: { status, category } });
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const s = list.summary || {};

  const act = async (c, fn, msg) => {
    setBusyId(c._id);
    setActionError('');
    try { await fn(); notify(msg); list.reload(); } catch (e) { setActionError(e.message); } finally { setBusyId(null); }
  };
  const toForm = (c) => ({
    ...EMPTY, ...c, routes: (c.routes || []).map((r) => r._id || r), validFrom: c.validFrom || '', validTo: c.validTo || '',
    description: c.description || '', maxDiscount: c.maxDiscount || '', minBookingAmount: c.minBookingAmount || '',
    usageLimit: c.usageLimit || '', perUserLimit: c.perUserLimit || '',
  });
  const conditions = (c) => [
    c.minBookingAmount ? `Min ${formatINR(c.minBookingAmount)}` : null,
    c.newUsersOnly ? 'First-time only' : null,
    c.perUserLimit ? `${c.perUserLimit}× per customer` : null,
    c.paymentMethods?.length ? c.paymentMethods.map(methodLabel).join(', ') : null,
    c.routes?.length ? `${c.routes.length} route${c.routes.length > 1 ? 's' : ''}` : null,
  ].filter(Boolean);

  return (
    <div>
      <Header crumb="All Coupons" title="Coupon Management" icon={Tag}
        sub="Promo code banao, rules set karo aur dekho kitni baar use hua. Cancel hone par use wapas mil jata hai."
        action={<button className="btn btn-primary" onClick={() => setEditing(EMPTY)}><Plus size={16} /><span>Create Coupon</span></button>} />

      <div className="kpi-grid">
        <StatCard label="Total Coupons" value={s.total ?? '—'} tone="blue" icon={Tag} />
        <StatCard label="Live Now" value={s.live ?? '—'} tone="green" icon={CheckCircle2} />
        <StatCard label="Total Redemptions" value={s.redemptions ?? '—'} sub="live bookings" tone="purple" icon={Users} />
        <StatCard label="Discount Given" value={formatINR(s.discountGiven || 0)} tone="amber" icon={Percent} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap"><Search size={16} color="#64748b" /><input placeholder="Search coupon code or offer name..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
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
            <thead><tr><th>Code</th><th>Offer</th><th>Discount</th><th>Conditions</th><th>Uses</th><th>Discount Given</th><th>Validity</th><th>State</th><th>Actions</th></tr></thead>
            <tbody>
              {list.items.length === 0 && <EmptyRow colSpan={9} loading={list.loading}>{list.search || status || category ? 'Koi coupon nahi mila.' : 'Abhi koi coupon nahi hai. "Create Coupon" se pehla banao.'}</EmptyRow>}
              {list.items.map((c) => (
                <tr key={c._id}>
                  <td><strong style={{ color: '#1458e8', letterSpacing: '0.03em' }}>{c.code}</strong></td>
                  <td><div style={{ fontWeight: 700 }}>{c.name}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{catLabel(c.category)}{c.description ? ` • ${c.description}` : ''}</div></td>
                  <td><span className="status-badge badge-success">{discountLabel(c)}</span></td>
                  <td style={{ fontSize: 12 }}>{conditions(c).length ? conditions(c).map((x) => <div key={x}>{x}</div>) : <span style={{ color: '#64748b' }}>Koi nahi</span>}</td>
                  <td><strong>{c.usedCount}</strong>{c.usageLimit ? <span style={{ color: '#64748b' }}> / {c.usageLimit}</span> : ''}</td>
                  <td>{formatINR(c.stats?.discountGiven || 0)}</td>
                  <td style={{ fontSize: 12 }}>{c.validFrom || c.validTo ? `${c.validFrom ? fmtDate(c.validFrom) : '…'} – ${c.validTo ? fmtDate(c.validTo) : '…'}` : 'Always'}</td>
                  <td><span className={`status-badge ${STATE_BADGE[c.state]?.[0]}`}>{STATE_BADGE[c.state]?.[1]}</span></td>
                  <td>
                    <div className="action-btn-group">
                      {busyId === c._id ? <Loader2 size={15} className="spin" /> : (
                        <>
                          <button className="tbl-icon-btn" title={c.status === 'active' ? 'Deactivate' : 'Activate'}
                            onClick={() => act(c, () => couponsApi.update(c._id, { status: c.status === 'active' ? 'inactive' : 'active' }), `${c.code} ${c.status === 'active' ? 'deactivated' : 'activated'}`)}>
                            {c.status === 'active' ? <PauseCircle size={14} /> : <CheckCircle2 size={14} />}
                          </button>
                          <button className="tbl-icon-btn" title="Edit" onClick={() => setEditing(toForm(c))}><Pencil size={14} /></button>
                          <button className="tbl-icon-btn danger" title="Delete" onClick={() => window.confirm(`Coupon ${c.code} delete karein?`) && act(c, () => couponsApi.remove(c._id), `${c.code} deleted`)}><Trash2 size={14} /></button>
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

      {editing && (
        <CouponForm initial={editing} onClose={() => setEditing(null)}
          onSaved={(c) => { notify(`Coupon ${c.code} ${editing._id ? 'updated' : 'created'}`); setEditing(null); list.reload(); }} />
      )}
    </div>
  );
}

const shortDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

function CouponReports() {
  const [to, setTo] = useState(todayIST());
  const [from, setFrom] = useState(() => {
    const d = new Date(`${todayIST()}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 29);
    return d.toISOString().slice(0, 10);
  });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    couponsApi.report({ from, to })
      .then((r) => alive && setData(r.data))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [from, to]);

  const t = data?.totals || {};
  const trend = data?.trend || [];
  const step = Math.max(1, Math.ceil(trend.length / 6));
  const shown = trend.filter((_, i) => i % step === 0 || i === trend.length - 1);

  return (
    <div>
      <Header crumb="Coupon Usage Reports" title="Coupon Usage Reports" icon={BarChart3}
        sub="Booking date ke hisaab se: kitne coupon lage, kitna discount gaya, kitni kamai hui. Cancelled bookings shamil nahi."
        action={(
          <div style={{ display: 'flex', gap: 8 }}>
            <input type="date" className="filter-select" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
            <input type="date" className="filter-select" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} />
          </div>
        )} />

      <ErrorBox>{error}</ErrorBox>

      <div className="kpi-grid">
        <StatCard label="Coupon Uses" value={loading ? '…' : t.uses ?? 0} sub={t.bookings ? `${t.share}% of ${t.bookings} bookings` : undefined} tone="blue" icon={Tag} />
        <StatCard label="Unique Customers" value={loading ? '…' : t.uniqueUsers ?? 0} tone="purple" icon={Users} />
        <StatCard label="Total Discount Given" value={formatINR(t.discountGiven || 0)} sub={t.uses ? `avg ${formatINR(t.avgDiscount)} / booking` : undefined} tone="amber" icon={Percent} />
        <StatCard label="Revenue After Discount" value={formatINR(t.revenue || 0)} tone="green" icon={IndianRupee} />
      </div>

      <div className="dashboard-charts-grid">
        <div className="card">
          <div className="card-header"><div className="card-title">Coupon Usage Trend</div></div>
          <div className="card-body">
            {trend.length > 0
              ? <AreaTrendChart labels={shown.map((d) => shortDate(d.date))} seriesA={shown.map((d) => d.uses)} labelA="Coupon uses per day" />
              : <div style={{ color: '#64748b', fontSize: 13 }}>{loading ? 'Loading…' : 'Koi data nahi.'}</div>}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><div className="card-title">Usage by Coupon Type</div></div>
          <div className="card-body">
            {data?.byCategory?.length
              ? <DonutChart
                  segments={data.byCategory.map((c) => ({ label: catLabel(c.category), value: c.uses, color: CAT_COLORS[c.category] || '#64748b', display: `${c.uses}` }))}
                  centerValue={String(t.uses)} centerLabel="Total Uses" />
              : <div style={{ color: '#64748b', fontSize: 13 }}>{loading ? 'Loading…' : 'Is range me koi coupon use nahi hua.'}</div>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Code</th><th>Offer</th><th>Type</th><th>Discount</th><th>Uses</th><th>Customers</th><th>Discount Given</th><th>Revenue</th><th>Share</th><th>State</th></tr></thead>
            <tbody>
              {!data?.coupons?.length && <EmptyRow colSpan={10} loading={loading}>Is date range me kisi booking par coupon nahi laga.</EmptyRow>}
              {data?.coupons?.map((c) => (
                <tr key={c._id}>
                  <td><strong style={{ color: '#1458e8' }}>{c.code}</strong></td>
                  <td>{c.name}</td>
                  <td><span className="status-badge badge-info">{catLabel(c.category)}</span></td>
                  <td>{c.discountType ? discountLabel(c) : '—'}</td>
                  <td><strong>{c.uses}</strong></td>
                  <td>{c.uniqueUsers}</td>
                  <td>{formatINR(c.discountGiven)}</td>
                  <td>{formatINR(c.revenue)}</td>
                  <td>{c.share}%</td>
                  <td><span className={`status-badge ${STATE_BADGE[c.state]?.[0]}`}>{STATE_BADGE[c.state]?.[1]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function Coupons({ mode = 'list' }) {
  return mode === 'reports' ? <CouponReports /> : <CouponList />;
}
