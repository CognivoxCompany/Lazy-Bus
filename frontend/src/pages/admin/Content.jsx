import React, { useEffect, useRef, useState } from 'react';
import { FileText, Image as ImageIcon, HelpCircle, Plus, Pencil, Trash2, Loader2, CheckCircle2, PauseCircle, Search, Upload, Save, Globe, X } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { contentApi } from '../../api/fleet.api';
import { fmtDate, fmtDateTime, personName } from '../../components/admin/BookingParts';

const PLACEMENTS = [['home_hero', 'Home page hero'], ['offers', 'Offers section'], ['search_results', 'Search results']];
const placeLabel = (p) => PLACEMENTS.find(([k]) => k === p)?.[1] || p;
const FAQ_CATS = [['booking', 'Booking'], ['payment', 'Payment'], ['cancellation', 'Cancellation & Refund'], ['travel', 'Travel'], ['account', 'Account'], ['general', 'General']];
const catLabel = (c) => FAQ_CATS.find(([k]) => k === c)?.[1] || c;
const BANNER_STATE = { live: ['badge-success', 'Live'], scheduled: ['badge-info', 'Scheduled'], expired: ['badge-neutral', 'Expired'], inactive: ['badge-neutral', 'Inactive'] };

const useAct = (reload) => {
  const { notify } = useAdminData();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const act = async (id, fn, msg) => {
    setBusyId(id);
    setError('');
    try { await fn(); notify(msg); reload(); } catch (e) { setError(e.message); } finally { setBusyId(null); }
  };
  return { busyId, error, act };
};

/* ------------------------------- Banners ------------------------------- */

const EMPTY_BANNER = { title: '', subtitle: '', placement: 'home_hero', ctaLabel: '', ctaLink: '', couponCode: '', order: 10, startDate: '', endDate: '', status: 'active' };

function BannerForm({ initial, onClose, onSaved }) {
  const { notify } = useAdminData();
  const [form, setForm] = useState(initial);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initial.imageUrl || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => () => { if (preview.startsWith('blob:')) URL.revokeObjectURL(preview); }, [preview]);
  const pick = (f) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setError('Image JPG, PNG ya WEBP honi chahiye.'); return; }
    if (f.size > 2 * 1024 * 1024) { setError('Image 2 MB se chhoti honi chahiye.'); return; }
    setError('');
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const save = async () => {
    setSaving(true);
    setError('');
    const body = {
      title: form.title.trim(), subtitle: form.subtitle.trim(), placement: form.placement, ctaLabel: form.ctaLabel.trim(), ctaLink: form.ctaLink.trim(),
      couponCode: form.couponCode.trim().toUpperCase(), order: Number(form.order) || 0,
      startDate: form.startDate || null, endDate: form.endDate || null, status: form.status,
    };
    try {
      const r = form._id ? await contentApi.banners.update(form._id, body) : await contentApi.banners.create(body);
      let item = r.data.item;
      if (file) {
        try { item = (await contentApi.banners.uploadImage(item._id, file)).data.item; } catch (e) { notify(`Banner saved, but image upload failed: ${e.message}`); }
      }
      onSaved(item);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const canSave = !saving && form.title.trim().length >= 3;

  return (
    <Modal open onClose={() => !saving && onClose()} title={form._id ? 'Edit Banner' : 'New Banner'} subtitle="Customer website aur app pe dikhne wala banner. Khali dates = hamesha." maxWidth={680}
      footer={<><button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!canSave} onClick={save}>{saving && <Loader2 size={15} className="spin" />} {form._id ? 'Save Changes' : 'Create Banner'}</button></>}>
      <div className="form-grid">
        <div className="form-field" style={{ gridColumn: '1 / -1' }}>
          <label>Image (1600 × 600 best, max 2 MB)</label>
          <div onClick={() => fileRef.current?.click()} style={{ height: 150, borderRadius: 12, border: '1.5px dashed #cbd5e1', background: preview ? `center / cover no-repeat url("${preview}")` : '#f8fafc', display: 'grid', placeItems: 'center', cursor: 'pointer', color: '#64748b', fontSize: 13 }}>
            {!preview && <span><Upload size={16} style={{ verticalAlign: -3 }} /> Image chuniye</span>}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <div className="form-field"><label>Title *</label><input className="form-control" maxLength={100} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Diwali Sale — 20% off" /></div>
        <div className="form-field"><label>Subtitle</label><input className="form-control" maxLength={200} value={form.subtitle} onChange={(e) => set('subtitle', e.target.value)} /></div>
        <div className="form-field"><label>Where</label>
          <select className="form-control" value={form.placement} onChange={(e) => set('placement', e.target.value)}>{PLACEMENTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        <div className="form-field"><label>Order (small first)</label><input type="number" min={0} max={999} className="form-control" value={form.order} onChange={(e) => set('order', e.target.value)} /></div>
        <div className="form-field"><label>Button text</label><input className="form-control" maxLength={30} value={form.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} placeholder="Book Now" /></div>
        <div className="form-field"><label>Button link</label><input className="form-control" maxLength={300} value={form.ctaLink} onChange={(e) => set('ctaLink', e.target.value)} placeholder="/offers or https://..." /></div>
        <div className="form-field"><label>Coupon code (optional)</label><input className="form-control" maxLength={20} value={form.couponCode} onChange={(e) => set('couponCode', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="DIWALI20" /></div>
        <div className="form-field"><label>Status</label>
          <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
        <div className="form-field"><label>Show from</label><input type="date" className="form-control" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} /></div>
        <div className="form-field"><label>Show until</label><input type="date" className="form-control" value={form.endDate} min={form.startDate || undefined} onChange={(e) => set('endDate', e.target.value)} /></div>
      </div>
      {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
    </Modal>
  );
}

function Banners() {
  const [placement, setPlacement] = useState('');
  const list = useServerList(contentApi.banners.list, { filters: { placement } });
  const [editing, setEditing] = useState(null);
  const { busyId, error, act } = useAct(list.reload);
  const { notify } = useAdminData();
  const s = list.summary || {};
  const toForm = (b) => ({ ...EMPTY_BANNER, ...b, startDate: b.startDate || '', endDate: b.endDate || '', subtitle: b.subtitle || '', ctaLabel: b.ctaLabel || '', ctaLink: b.ctaLink || '', couponCode: b.couponCode || '' });

  return (
    <>
      <div className="kpi-grid">
        <StatCard label="Total Banners" value={s.total ?? '—'} tone="blue" icon={ImageIcon} />
        <StatCard label="Live Now" value={s.live ?? '—'} tone="green" icon={CheckCircle2} />
        <StatCard label="Scheduled" value={s.scheduled ?? '—'} tone="purple" icon={PauseCircle} />
      </div>
      <div className="filter-bar">
        <div className="filter-input-wrap"><Search size={16} color="#64748b" /><input placeholder="Search banners..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
        <select className="filter-select" value={placement} onChange={(e) => setPlacement(e.target.value)}>
          <option value="">All placements</option>{PLACEMENTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <button className="btn btn-primary" onClick={() => setEditing(EMPTY_BANNER)}><Plus size={16} /><span>New Banner</span></button>
      </div>
      <ErrorBox>{list.error || error}</ErrorBox>
      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Banner</th><th>Where</th><th>Button</th><th>Dates</th><th>Order</th><th>State</th><th>Actions</th></tr></thead>
            <tbody>
              {!list.items.length && <EmptyRow colSpan={7} loading={list.loading}>Abhi koi banner nahi. "New Banner" se banao.</EmptyRow>}
              {list.items.map((b) => (
                <tr key={b._id}>
                  <td>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <div style={{ width: 86, height: 34, borderRadius: 6, flexShrink: 0, background: b.imageUrl ? `center / cover url("${b.imageUrl}")` : '#e2e8f0', display: 'grid', placeItems: 'center' }}>{!b.imageUrl && <ImageIcon size={14} color="#94a3b8" />}</div>
                      <div><div style={{ fontWeight: 700 }}>{b.title}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{b.subtitle}{b.couponCode ? ` • code ${b.couponCode}` : ''}</div></div>
                    </div>
                  </td>
                  <td style={{ fontSize: 12.5 }}>{placeLabel(b.placement)}</td>
                  <td style={{ fontSize: 12 }}>{b.ctaLabel ? <><strong>{b.ctaLabel}</strong><div style={{ color: '#64748b' }}>{b.ctaLink}</div></> : '—'}</td>
                  <td style={{ fontSize: 12 }}>{b.startDate || b.endDate ? `${b.startDate ? fmtDate(b.startDate) : '…'} – ${b.endDate ? fmtDate(b.endDate) : '…'}` : 'Always'}</td>
                  <td>{b.order}</td>
                  <td><span className={`status-badge ${BANNER_STATE[b.state]?.[0]}`}>{BANNER_STATE[b.state]?.[1]}</span></td>
                  <td>
                    <div className="action-btn-group">
                      {busyId === b._id ? <Loader2 size={15} className="spin" /> : (
                        <>
                          <button className="tbl-icon-btn" title={b.status === 'active' ? 'Deactivate' : 'Activate'} onClick={() => act(b._id, () => contentApi.banners.update(b._id, { status: b.status === 'active' ? 'inactive' : 'active' }), `Banner ${b.status === 'active' ? 'deactivated' : 'activated'}`)}>
                            {b.status === 'active' ? <PauseCircle size={14} /> : <CheckCircle2 size={14} />}
                          </button>
                          <button className="tbl-icon-btn" title="Edit" onClick={() => setEditing(toForm(b))}><Pencil size={14} /></button>
                          {b.imageUrl && <button className="tbl-icon-btn" title="Remove image" onClick={() => act(b._id, () => contentApi.banners.removeImage(b._id), 'Image removed')}><X size={14} /></button>}
                          <button className="tbl-icon-btn danger" title="Delete" onClick={() => window.confirm(`"${b.title}" delete karein?`) && act(b._id, () => contentApi.banners.remove(b._id), 'Banner deleted')}><Trash2 size={14} /></button>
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
      {editing && <BannerForm initial={editing} onClose={() => setEditing(null)} onSaved={(b) => { notify(`Banner "${b.title}" saved`); setEditing(null); list.reload(); }} />}
    </>
  );
}

/* --------------------------------- FAQs -------------------------------- */

const EMPTY_FAQ = { question: '', answer: '', category: 'general', order: 10, status: 'active' };

function FaqForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const save = async () => {
    setSaving(true);
    setError('');
    const body = { question: form.question.trim(), answer: form.answer.trim(), category: form.category, order: Number(form.order) || 0, status: form.status };
    try {
      const r = form._id ? await contentApi.faqs.update(form._id, body) : await contentApi.faqs.create(body);
      onSaved(r.data.item);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const canSave = !saving && form.question.trim().length >= 5 && form.answer.trim().length >= 5;
  return (
    <Modal open onClose={() => !saving && onClose()} title={form._id ? 'Edit FAQ' : 'New FAQ'} maxWidth={620}
      footer={<><button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!canSave} onClick={save}>{saving && <Loader2 size={15} className="spin" />} Save</button></>}>
      <div className="form-grid">
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Question *</label><input className="form-control" maxLength={200} value={form.question} onChange={(e) => set('question', e.target.value)} placeholder="Ticket kaise cancel karein?" /></div>
        <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Answer *</label><textarea className="form-control" rows={5} maxLength={2000} value={form.answer} onChange={(e) => set('answer', e.target.value)} /></div>
        <div className="form-field"><label>Category</label><select className="form-control" value={form.category} onChange={(e) => set('category', e.target.value)}>{FAQ_CATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="form-field"><label>Order (small first)</label><input type="number" min={0} max={999} className="form-control" value={form.order} onChange={(e) => set('order', e.target.value)} /></div>
        <div className="form-field"><label>Status</label><select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
      </div>
      {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
    </Modal>
  );
}

function Faqs() {
  const [category, setCategory] = useState('');
  const list = useServerList(contentApi.faqs.list, { filters: { category } });
  const [editing, setEditing] = useState(null);
  const { busyId, error, act } = useAct(list.reload);
  const { notify } = useAdminData();
  const s = list.summary || {};
  return (
    <>
      <div className="filter-bar">
        <div className="filter-input-wrap"><Search size={16} color="#64748b" /><input placeholder="Search questions or answers..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
        <select className="filter-select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>{FAQ_CATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <span style={{ fontSize: 12.5, color: '#64748b' }}>{s.active ?? 0} of {s.total ?? 0} shown to customers</span>
        <button className="btn btn-primary" onClick={() => setEditing(EMPTY_FAQ)}><Plus size={16} /><span>New FAQ</span></button>
      </div>
      <ErrorBox>{list.error || error}</ErrorBox>
      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Question &amp; Answer</th><th>Category</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {!list.items.length && <EmptyRow colSpan={5} loading={list.loading}>Abhi koi FAQ nahi. "New FAQ" se jodo.</EmptyRow>}
              {list.items.map((f) => (
                <tr key={f._id}>
                  <td style={{ maxWidth: 520 }}><div style={{ fontWeight: 700 }}>{f.question}</div><div style={{ fontSize: 12.5, color: '#475569', whiteSpace: 'pre-line' }}>{f.answer}</div></td>
                  <td><span className="status-badge badge-info">{catLabel(f.category)}</span></td>
                  <td>{f.order}</td>
                  <td><span className={`status-badge ${f.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>{f.status === 'active' ? 'Active' : 'Hidden'}</span></td>
                  <td>
                    <div className="action-btn-group">
                      {busyId === f._id ? <Loader2 size={15} className="spin" /> : (
                        <>
                          <button className="tbl-icon-btn" title={f.status === 'active' ? 'Hide' : 'Show'} onClick={() => act(f._id, () => contentApi.faqs.update(f._id, { status: f.status === 'active' ? 'inactive' : 'active' }), `FAQ ${f.status === 'active' ? 'hidden' : 'shown'}`)}>
                            {f.status === 'active' ? <PauseCircle size={14} /> : <CheckCircle2 size={14} />}
                          </button>
                          <button className="tbl-icon-btn" title="Edit" onClick={() => setEditing({ ...EMPTY_FAQ, ...f })}><Pencil size={14} /></button>
                          <button className="tbl-icon-btn danger" title="Delete" onClick={() => window.confirm('Ye FAQ delete karein?') && act(f._id, () => contentApi.faqs.remove(f._id), 'FAQ deleted')}><Trash2 size={14} /></button>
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
      {editing && <FaqForm initial={editing} onClose={() => setEditing(null)} onSaved={() => { notify('FAQ saved'); setEditing(null); list.reload(); }} />}
    </>
  );
}

/* --------------------------------- Pages ------------------------------- */

function Pages() {
  const { notify } = useAdminData();
  const [pages, setPages] = useState(null);
  const [slug, setSlug] = useState('terms');
  const [draft, setDraft] = useState({ title: '', body: '' });
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');

  const load = async (keep) => {
    try {
      const r = await contentApi.pages();
      setPages(r.data.items);
      const p = r.data.items.find((x) => x.slug === (keep || slug));
      if (p) setDraft({ title: p.title, body: p.body || '' });
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const page = pages?.find((p) => p.slug === slug);
  const dirty = page && (draft.title !== page.title || draft.body !== (page.body || ''));
  const choose = (s) => {
    if (dirty && !window.confirm('Bina save kiye badlav chale jayenge. Aage badhein?')) return;
    setSlug(s);
    const p = pages.find((x) => x.slug === s);
    setDraft({ title: p.title, body: p.body || '' });
    setError('');
  };
  const save = async (status) => {
    setSaving(status);
    setError('');
    try {
      const r = await contentApi.savePage(slug, { title: draft.title.trim(), body: draft.body, status, ...(page.updatedAt && { updatedAt: page.updatedAt }) });
      notify(r.message);
      await load(slug);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving('');
    }
  };

  if (!pages) return <div className="card"><div className="card-body">{error ? <ErrorBox>{error}</ErrorBox> : 'Loading…'}</div></div>;
  const words = draft.body.split(/\s+/).filter(Boolean).length;

  return (
    <div className="split-grid-main" style={{ gridTemplateColumns: '260px 1fr' }}>
      <div className="card" style={{ alignSelf: 'start' }}>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 10 }}>
          {pages.map((p) => (
            <button key={p.slug} onClick={() => choose(p.slug)}
              style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 10, border: 'none', cursor: 'pointer', background: p.slug === slug ? '#eff6ff' : 'transparent' }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: p.slug === slug ? '#1d4ed8' : '#0f172a' }}>{p.title}</div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                <span className={`status-badge ${p.status === 'published' ? 'badge-success' : 'badge-neutral'}`} style={{ padding: '1px 7px', fontSize: 10.5 }}>{p.status === 'published' ? `Live v${p.version}` : p.body ? 'Draft' : 'Not written'}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div className="card-title">{page.title}</div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>
              {page.updatedAt ? `Last saved ${fmtDateTime(page.updatedAt)}${page.updatedBy ? ` by ${personName(page.updatedBy)}` : ''}` : 'Abhi tak likha nahi gaya'}
              {page.status === 'published' && <> • <Globe size={11} style={{ verticalAlign: -1 }} /> /content/pages/{page.slug}</>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline" disabled={!!saving || !dirty} onClick={() => save('draft')}>{saving === 'draft' ? <Loader2 size={15} className="spin" /> : <Save size={15} />} Save Draft</button>
            <button className="btn btn-primary" disabled={!!saving || !draft.body.trim() || (!dirty && page.status === 'published')} onClick={() => save('published')}>
              {saving === 'published' ? <Loader2 size={15} className="spin" /> : <Globe size={15} />} {page.status === 'published' ? 'Publish Changes' : 'Publish'}
            </button>
            {page.status === 'published' && <button className="btn btn-outline" disabled={!!saving} onClick={() => window.confirm('Page ko customers se chhupa dein (draft)?') && save('draft')}>Unpublish</button>}
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {error && <ErrorBox>{error}</ErrorBox>}
          <div className="form-field"><label>Title</label><input className="form-control" maxLength={120} value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} /></div>
          <div className="form-field">
            <label>Text (plain text; khali line = naya paragraph)</label>
            <textarea className="form-control" rows={20} maxLength={60000} value={draft.body} onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))} style={{ fontFamily: 'inherit', lineHeight: 1.55 }} />
            <span style={{ fontSize: 11, color: '#94a3b8', textAlign: 'right' }}>{words} words • {draft.body.length}/60000{dirty ? ' • unsaved changes' : ''}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const TABS = [['banners', 'App Banners', ImageIcon], ['faqs', 'FAQs', HelpCircle], ['pages', 'Policies & Pages', FileText]];

export default function ContentManagementPage() {
  const [tab, setTab] = useState('banners');
  return (
    <div>
      <div className="breadcrumb-row"><span>Content Management</span><span>&gt;</span><strong>{TABS.find(([k]) => k === tab)[1]}</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><FileText size={22} /></div>
          <div>
            <h1 className="page-title">Content Management</h1>
            <p className="page-subtitle">Website aur app ke banners, FAQs aur Terms / Privacy / Refund pages. Customer site inhe bina login ke padhti hai.</p>
          </div>
        </div>
      </div>
      <div className="pill-tabs">
        {TABS.map(([k, l, Icon]) => (
          <button key={k} className={`pill-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}><Icon size={14} style={{ verticalAlign: -2, marginRight: 5 }} />{l}</button>
        ))}
      </div>
      {tab === 'banners' && <Banners />}
      {tab === 'faqs' && <Faqs />}
      {tab === 'pages' && <Pages />}
    </div>
  );
}
