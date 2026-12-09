import React, { useEffect, useState } from 'react';
import {
  Gift, Plus, Search, CheckCircle2, Users, Pencil, PauseCircle, Loader2, Trash2, Tag, Share2, Save, XCircle, Clock, IndianRupee, Power,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { referralApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';
import { fmtDate } from '../../components/admin/BookingParts';

/* Admin → Refer & Earn: programme settings, admin-made referral codes, and every referral. */

const rewardLabel = (r) => {
  if (!r || !r.value) return 'Nothing';
  return r.type === 'percent' ? `${r.value}% of first trip${r.maxAmount ? ` (max ₹${r.maxAmount})` : ''}` : `₹${r.value} flat`;
};
const personName = (u) => (u ? [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || u.phone : '—');
const STATE_BADGE = {
  live: ['badge-success', 'Live'], scheduled: ['badge-info', 'Scheduled'], expired: ['badge-neutral', 'Expired'],
  inactive: ['badge-neutral', 'Inactive'], used_up: ['badge-warning', 'Limit reached'],
};
const STATUS_BADGE = { pending: ['badge-warning', 'Pending'], rewarded: ['badge-success', 'Rewarded'], cancelled: ['badge-neutral', 'Cancelled'] };

function Header({ crumb, title, sub, icon: Icon, action }) {
  return (
    <>
      <div className="breadcrumb-row"><span>Refer &amp; Earn</span><span>&gt;</span><strong>{crumb}</strong></div>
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

/** Flat ₹ / percent picker with optional cap. */
function RewardInput({ label, hint, value, onChange, allowZero = true }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  const v = Number(value.value) || 0;
  const example = value.type === 'percent' ? Math.round(Math.min(1000 * v / 100, Number(value.maxAmount) || Infinity)) : v;
  return (
    <div className="form-field" style={{ gridColumn: '1 / -1' }}>
      <label>{label}</label>
      <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr 1fr', gap: 10 }}>
        <select className="form-control" value={value.type} onChange={(e) => set('type', e.target.value)}>
          <option value="flat">Flat (₹)</option><option value="percent">Percent (%)</option>
        </select>
        <input type="number" min={allowZero ? 0 : 1} max={value.type === 'percent' ? 100 : 10000} className="form-control"
          placeholder={value.type === 'percent' ? 'e.g. 10' : 'e.g. 20'} value={value.value} onChange={(e) => set('value', e.target.value)} />
        {value.type === 'percent'
          ? <input type="number" min={0} className="form-control" placeholder="Max ₹ (0 = no cap)" value={value.maxAmount} onChange={(e) => set('maxAmount', e.target.value)} />
          : <div />}
      </div>
      <span style={{ fontSize: 11.5, color: '#64748b' }}>{hint}{v > 0 ? ` • ₹1,000 ki first trip par ₹${example}` : allowZero ? ' • 0 = koi reward nahi' : ''}</span>
    </div>
  );
}

const ruleBody = (r) => ({ type: r.type, value: Number(r.value) || 0, ...(r.type === 'percent' ? { maxAmount: Number(r.maxAmount) || 0 } : {}) });
const ruleForm = (r) => ({ type: r?.type || 'flat', value: r?.value ?? '', maxAmount: r?.maxAmount || '' });

function ProgramSettings() {
  const { notify } = useAdminData();
  const [form, setForm] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const load = () => referralApi.program().then((r) => {
    const p = r.data.program;
    setStats(r.data.stats);
    setForm({ ...p, referrerReward: ruleForm(p.referrerReward), friendReward: ruleForm(p.friendReward) });
  }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const save = async (patch) => {
    setSaving(true);
    setError('');
    const f = { ...form, ...patch };
    try {
      await referralApi.saveProgram({
        enabled: f.enabled, referrerReward: ruleBody(f.referrerReward), friendReward: ruleBody(f.friendReward),
        minTripAmount: Number(f.minTripAmount) || 0, joinWindowDays: Number(f.joinWindowDays) || 30,
        maxRewardsPerReferrer: Number(f.maxRewardsPerReferrer) || 0, terms: f.terms || '',
      });
      notify(patch && 'enabled' in patch ? `Refer & Earn ${patch.enabled ? 'ON' : 'OFF'}` : 'Refer & Earn settings saved');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div><Header crumb="Program Settings" title="Refer & Earn" icon={Gift} sub="Loading…" /><ErrorBox>{error}</ErrorBox></div>;
  const s = stats || {};
  return (
    <div>
      <Header crumb="Program Settings" title="Refer & Earn" icon={Gift}
        sub="Customer apna code share karta hai; dost pehli trip poori karta hai tab dono ko reward milta hai. Yahan reward, rules aur on/off set karo."
        action={(
          <button className={`btn ${form.enabled ? 'btn-outline' : 'btn-primary'}`} disabled={saving}
            onClick={() => (!form.enabled || window.confirm('Refer & Earn band karein? App me page chhup jayega aur naye code use nahi honge. Pehle se lage code ka reward milta rahega.')) && save({ enabled: !form.enabled })}>
            {saving ? <Loader2 size={16} className="spin" /> : <Power size={16} />}<span>{form.enabled ? 'Turn OFF' : 'Turn ON'}</span>
          </button>
        )} />

      <div className="kpi-grid">
        <StatCard label="Status" value={form.enabled ? 'ON' : 'OFF'} sub={form.enabled ? 'app me dikh raha hai' : 'app me chhupa hai'} tone={form.enabled ? 'green' : 'amber'} icon={Power} />
        <StatCard label="Total Referrals" value={s.total ?? '—'} sub={`${s.pending || 0} pending • ${s.cancelled || 0} cancelled`} tone="blue" icon={Users} />
        <StatCard label="Rewarded" value={s.rewarded ?? '—'} sub="dost ne pehli trip poori ki" tone="purple" icon={CheckCircle2} />
        <StatCard label="Rewards Given" value={formatINR(s.rewardsGiven || 0)} sub={`${s.activeCodes || 0} admin codes active`} tone="amber" icon={IndianRupee} />
      </div>

      <ErrorBox>{error}</ErrorBox>

      <div className="card">
        <div className="card-header"><div className="card-title">Rewards &amp; Rules</div></div>
        <div className="card-body">
          <div className="form-grid">
            <RewardInput label="Code share karne wale ko (Referrer)" hint="Jiska code use hua" value={form.referrerReward} onChange={(v) => set('referrerReward', v)} />
            <RewardInput label="Naye dost ko (Friend)" hint="Jisne code dala" value={form.friendReward} onChange={(v) => set('friendReward', v)} />
            <div className="form-field"><label>Pehli trip ka minimum fare (₹, 0 = koi nahi)</label>
              <input type="number" min={0} className="form-control" value={form.minTripAmount} onChange={(e) => set('minTripAmount', e.target.value)} />
            </div>
            <div className="form-field"><label>Sign-up ke kitne din tak code daal sakte hain</label>
              <input type="number" min={1} max={365} className="form-control" value={form.joinWindowDays} onChange={(e) => set('joinWindowDays', e.target.value)} />
            </div>
            <div className="form-field"><label>Ek customer kitne dosto ka reward le sakta hai (0 = unlimited)</label>
              <input type="number" min={0} className="form-control" value={form.maxRewardsPerReferrer} onChange={(e) => set('maxRewardsPerReferrer', e.target.value)} />
              <span style={{ fontSize: 11.5, color: '#64748b' }}>Limit ke baad bhi dost ko apna reward milta hai.</span>
            </div>
            <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Terms &amp; Conditions (app me dikhenge)</label>
              <textarea className="form-control" rows={4} maxLength={2000} placeholder="e.g. Reward pehli completed trip ke baad milta hai. Cancel ki gayi booking count nahi hoti."
                value={form.terms} onChange={(e) => set('terms', e.target.value)} />
            </div>
          </div>
          <div style={{ fontSize: 12, color: '#64748b', margin: '10px 0 14px' }}>
            Badlav sirf naye referrals par lagta hai. Jo code pehle lag chuka hai, uska reward wahi rahega jo us waqt tha.
          </div>
          <button className="btn btn-primary" disabled={saving} onClick={() => save()}>
            {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}<span>Save Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}

const EMPTY_CODE = { code: '', name: '', description: '', friendReward: { type: 'flat', value: '', maxAmount: '' }, usageLimit: '', validFrom: '', validTo: '', status: 'active' };

function CodeForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const used = form.usedCount > 0;
  const save = async () => {
    setSaving(true);
    setError('');
    const body = {
      code: form.code.trim().toUpperCase(), name: form.name.trim(), description: form.description.trim(),
      friendReward: ruleBody(form.friendReward), usageLimit: Number(form.usageLimit) || 0,
      validFrom: form.validFrom || null, validTo: form.validTo || null, status: form.status,
    };
    if (used) delete body.code;
    try {
      const r = form._id ? await referralApi.codes.update(form._id, body) : await referralApi.codes.create(body);
      onSaved(r.data.item);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const canSave = !saving && /^[A-Za-z0-9]{4,20}$/.test(form.code.trim()) && form.name.trim().length >= 2 && Number(form.friendReward.value) > 0;
  return (
    <Modal open onClose={() => !saving && onClose()} title={form._id ? `Edit Code ${initial.code}` : 'Create Referral Code'}
      subtitle="Partner, influencer ya campaign ke liye code. Naya customer ye code daalega to pehli trip ke baad use reward milega." maxWidth={640}
      footer={<><button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!canSave} onClick={save}>{saving && <Loader2 size={15} className="spin" />} {form._id ? 'Save Changes' : 'Create Code'}</button></>}>
      <div className="form-grid">
        <div className="form-field"><label>Code *</label>
          <input className="form-control" maxLength={20} placeholder="RAHUL20" value={form.code} disabled={used}
            onChange={(e) => set('code', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
          {used && <span style={{ fontSize: 11.5, color: '#64748b' }}>Use ho chuka hai, code nahi badal sakte.</span>}
        </div>
        <div className="form-field"><label>Name *</label><input className="form-control" maxLength={80} placeholder="Rahul (YouTube)" value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
        <RewardInput label="Reward (naye customer ko) *" hint="Pehli completed trip ke baad" value={form.friendReward} onChange={(v) => set('friendReward', v)} allowZero={false} />
        <div className="form-field"><label>Total uses (0 = unlimited)</label><input type="number" min={0} className="form-control" value={form.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} /></div>
        <div className="form-field"><label>Status</label>
          <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
        <div className="form-field"><label>Valid from</label><input type="date" className="form-control" value={form.validFrom} onChange={(e) => set('validFrom', e.target.value)} /></div>
        <div className="form-field"><label>Valid to</label><input type="date" className="form-control" value={form.validTo} min={form.validFrom || undefined} onChange={(e) => set('validTo', e.target.value)} /></div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Description</label><input className="form-control" maxLength={300} value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
      </div>
      {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
    </Modal>
  );
}

function CodeList() {
  const { notify } = useAdminData();
  const [status, setStatus] = useState('');
  const list = useServerList(referralApi.codes.list, { filters: { status } });
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const act = async (c, fn, msg) => {
    setBusyId(c._id);
    setActionError('');
    try { await fn(); notify(msg); list.reload(); } catch (e) { setActionError(e.message); } finally { setBusyId(null); }
  };
  const toForm = (c) => ({
    ...EMPTY_CODE, ...c, description: c.description || '', friendReward: ruleForm(c.friendReward),
    usageLimit: c.usageLimit || '', validFrom: c.validFrom || '', validTo: c.validTo || '',
  });
  return (
    <div>
      <Header crumb="Referral Codes" title="Referral Codes" icon={Tag}
        sub="Admin ke banaye codes: naam, flat ₹ ya % reward, limit aur dates. Customers ke apne codes alag hain (All Referrals me dikhenge)."
        action={<button className="btn btn-primary" onClick={() => setEditing(EMPTY_CODE)}><Plus size={16} /><span>Create Code</span></button>} />

      <div className="filter-bar">
        <div className="filter-input-wrap"><Search size={16} color="#64748b" /><input placeholder="Search code or name..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
        <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
      </div>

      <ErrorBox>{list.error || actionError}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Code</th><th>Name</th><th>Reward</th><th>Used</th><th>Rewarded</th><th>Given</th><th>Validity</th><th>State</th><th>Actions</th></tr></thead>
            <tbody>
              {list.items.length === 0 && <EmptyRow colSpan={9} loading={list.loading}>{list.search || status ? 'Koi code nahi mila.' : 'Abhi koi code nahi. "Create Code" se banao.'}</EmptyRow>}
              {list.items.map((c) => (
                <tr key={c._id}>
                  <td><strong style={{ color: '#1458e8', letterSpacing: '0.03em' }}>{c.code}</strong></td>
                  <td><div style={{ fontWeight: 700 }}>{c.name}</div>{c.description && <div style={{ fontSize: 11.5, color: '#64748b' }}>{c.description}</div>}</td>
                  <td><span className="status-badge badge-success">{rewardLabel(c.friendReward)}</span></td>
                  <td><strong>{c.usedCount}</strong>{c.usageLimit ? <span style={{ color: '#64748b' }}> / {c.usageLimit}</span> : ''}</td>
                  <td>{c.stats?.rewarded || 0}</td>
                  <td>{formatINR(c.stats?.given || 0)}</td>
                  <td style={{ fontSize: 12 }}>{c.validFrom || c.validTo ? `${c.validFrom ? fmtDate(c.validFrom) : '…'} – ${c.validTo ? fmtDate(c.validTo) : '…'}` : 'Always'}</td>
                  <td><span className={`status-badge ${STATE_BADGE[c.state]?.[0]}`}>{STATE_BADGE[c.state]?.[1]}</span></td>
                  <td>
                    <div className="action-btn-group">
                      {busyId === c._id ? <Loader2 size={15} className="spin" /> : (
                        <>
                          <button className="tbl-icon-btn" title={c.status === 'active' ? 'Deactivate' : 'Activate'}
                            onClick={() => act(c, () => referralApi.codes.update(c._id, { status: c.status === 'active' ? 'inactive' : 'active' }), `${c.code} ${c.status === 'active' ? 'deactivated' : 'activated'}`)}>
                            {c.status === 'active' ? <PauseCircle size={14} /> : <CheckCircle2 size={14} />}
                          </button>
                          <button className="tbl-icon-btn" title="Edit" onClick={() => setEditing(toForm(c))}><Pencil size={14} /></button>
                          <button className="tbl-icon-btn danger" title="Delete" onClick={() => window.confirm(`Code ${c.code} delete karein?`) && act(c, () => referralApi.codes.remove(c._id), `${c.code} deleted`)}><Trash2 size={14} /></button>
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
        <CodeForm initial={editing} onClose={() => setEditing(null)}
          onSaved={(c) => { notify(`Code ${c.code} ${editing._id ? 'updated' : 'created'}`); setEditing(null); list.reload(); }} />
      )}
    </div>
  );
}

function ReferralList() {
  const { notify } = useAdminData();
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const list = useServerList(referralApi.referrals, { filters: { status, source } });
  const [cancelling, setCancelling] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const doCancel = async () => {
    setBusy(true);
    setError('');
    try {
      await referralApi.cancel(cancelling._id, reason.trim());
      notify('Referral cancelled');
      setCancelling(null);
      list.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const amount = (r, side) => {
    if (r.status !== 'rewarded') return r.rules?.[side] ? rewardLabel(r.rules[side]) : '—';
    const v = side === 'referrer' ? (r.rules ? r.referrerReward : r.rewardAmount) : (r.rules ? r.refereeReward : r.rewardAmount);
    return formatINR(v || 0);
  };

  return (
    <div>
      <Header crumb="All Referrals" title="All Referrals" icon={Share2}
        sub="Kisne kiska code use kiya, pehli trip hui ya nahi, aur kitna reward gaya. Fake/galat referral ko pending rehte cancel kar sakte ho." />

      <div className="filter-bar">
        <div className="filter-input-wrap"><Search size={16} color="#64748b" /><input placeholder="Search name, email, phone or code..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
        <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Status</option><option value="pending">Pending</option><option value="rewarded">Rewarded</option><option value="cancelled">Cancelled</option>
        </select>
        <select className="filter-select" value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="">All Codes</option><option value="customer">Customer codes</option><option value="admin">Admin codes</option>
        </select>
      </div>

      <ErrorBox>{list.error}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Joined</th><th>Code</th><th>Referrer</th><th>Friend</th><th>First Trip</th><th>Referrer Reward</th><th>Friend Reward</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {list.items.length === 0 && <EmptyRow colSpan={9} loading={list.loading}>{list.search || status || source ? 'Koi referral nahi mila.' : 'Abhi tak kisi ne referral code use nahi kiya.'}</EmptyRow>}
              {list.items.map((r) => (
                <tr key={r._id}>
                  <td style={{ fontSize: 12 }}>{new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td><strong style={{ color: '#1458e8' }}>{r.code}</strong>{r.source === 'admin' && <div style={{ fontSize: 11 }}><span className="status-badge badge-info">{r.adminCode?.name || 'Admin code'}</span></div>}</td>
                  <td>{r.referrer ? <><div style={{ fontWeight: 700 }}>{personName(r.referrer)}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{r.referrer.phone || r.referrer.email}</div></> : <span style={{ color: '#64748b' }}>—</span>}</td>
                  <td><div style={{ fontWeight: 700 }}>{personName(r.referee)}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{r.referee?.phone || r.referee?.email}</div></td>
                  <td style={{ fontSize: 12 }}>{r.booking ? <><div>{r.booking.bookingNo}</div><div style={{ color: '#64748b' }}>{formatINR(r.booking.fare?.total || 0)}</div></> : <span style={{ color: '#64748b' }}><Clock size={12} /> Not yet</span>}</td>
                  <td style={{ fontSize: 12 }}>{r.referrer ? amount(r, 'referrer') : '—'}</td>
                  <td style={{ fontSize: 12 }}>{amount(r, 'friend')}</td>
                  <td>
                    <span className={`status-badge ${STATUS_BADGE[r.status]?.[0]}`}>{STATUS_BADGE[r.status]?.[1]}</span>
                    {r.cancelReason && <div style={{ fontSize: 11, color: '#64748b', maxWidth: 160 }}>{r.cancelReason}</div>}
                  </td>
                  <td>
                    {r.status === 'pending' && (
                      <button className="tbl-icon-btn danger" title="Cancel referral" onClick={() => { setCancelling(r); setReason(''); setError(''); }}><XCircle size={14} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>

      {cancelling && (
        <Modal open onClose={() => !busy && setCancelling(null)} title="Cancel Referral"
          subtitle={`${personName(cancelling.referee)} ne code ${cancelling.code} use kiya. Cancel karne par kisi ko reward nahi milega, aur customer naya code daal sakta hai.`} maxWidth={480}
          footer={<><button className="btn btn-outline" disabled={busy} onClick={() => setCancelling(null)}>Back</button>
            <button className="btn btn-primary" disabled={busy || reason.trim().length < 3} onClick={doCancel}>{busy && <Loader2 size={15} className="spin" />} Cancel Referral</button></>}>
          <div className="form-field"><label>Reason *</label>
            <input className="form-control" maxLength={300} placeholder="e.g. Same phone as referrer" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
        </Modal>
      )}
    </div>
  );
}

export default function ReferEarn({ mode = 'settings' }) {
  if (mode === 'codes') return <CodeList />;
  if (mode === 'list') return <ReferralList />;
  return <ProgramSettings />;
}

