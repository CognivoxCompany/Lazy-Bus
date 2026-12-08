import React, { useCallback, useEffect, useState } from 'react';
import { Camera, Loader2, MapPin, Plus, Receipt, Trash2, UserRound, Users, Mail } from 'lucide-react';
import { customerApi } from '../../api/public.api';
import { useAuth } from '../../context/AuthContext';
import { usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function Profile() {
  usePageTitle('My profile');
  const { updateUser } = useAuth();
  const [tab, setTab] = useState('info'); // info | passengers | addresses | payments
  const [summary, setSummary] = useState(null);
  const [passengers, setPassengers] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [paymentsData, setPaymentsData] = useState({ items: [], summary: { totalPaid: 0, totalRefunded: 0 } });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Personal info form
  const [info, setInfo] = useState({ firstName: '', lastName: '', contactPhone: '', gender: '', dateOfBirth: '' });
  const [savingInfo, setSavingInfo] = useState(false);

  // Email change flow
  const [newEmail, setNewEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailStep, setEmailStep] = useState('idle'); // idle | otp
  const [emailBusy, setEmailBusy] = useState(false);

  // New passenger / address forms
  const [paxForm, setPaxForm] = useState({ name: '', age: '', gender: 'male', isSelf: false });
  const [addrForm, setAddrForm] = useState({ label: 'home', name: '', line1: '', landmark: '', city: '', state: '', pincode: '', isDefault: false });
  const [itemBusy, setItemBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, pRes, aRes, payRes] = await Promise.all([
        customerApi.summary(),
        customerApi.passengers(),
        customerApi.addresses(),
        customerApi.payments({ limit: 25 }).catch(() => ({ data: { items: [], summary: { totalPaid: 0, totalRefunded: 0 } } })),
      ]);
      const s = sRes.data;
      setSummary(s);
      updateUser(s.user);
      setInfo({
        firstName: s.user.firstName || '',
        lastName: s.user.lastName || '',
        contactPhone: (s.user.contactPhone || '').replace(/^\+91/, ''),
        gender: s.user.gender || '',
        dateOfBirth: s.user.dateOfBirth || '',
      });
      setPassengers(pRes.data.passengers || []);
      setAddresses(aRes.data.addresses || []);
      setPaymentsData(payRes.data);
    } catch (e) {
      setError(e.message || 'Could not load profile.');
    } finally {
      setLoading(false);
    }
  }, [updateUser]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const flash = (m) => { setMsg(m); setError(''); };

  const saveInfo = async (e) => {
    e.preventDefault();
    setSavingInfo(true);
    setMsg('');
    setError('');
    try {
      const r = await customerApi.updateProfile(info);
      updateUser(r.data.user);
      setSummary((prev) => (prev ? { ...prev, user: r.data.user } : prev));
      flash('Personal information updated.');
    } catch (e2) {
      setError(e2.message || 'Could not update profile.');
    } finally {
      setSavingInfo(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const r = await customerApi.uploadPhoto(file);
      updateUser(r.data.user);
      setSummary((prev) => (prev ? { ...prev, user: r.data.user } : prev));
      flash('Profile photo updated.');
    } catch (e2) {
      setError(e2.message || 'Could not upload photo.');
    }
  };

  const removePhoto = async () => {
    setError('');
    try {
      const r = await customerApi.removePhoto();
      updateUser(r.data.user);
      setSummary((prev) => (prev ? { ...prev, user: r.data.user } : prev));
      flash('Profile photo removed.');
    } catch (e2) {
      setError(e2.message || 'Could not remove photo.');
    }
  };

  const sendEmailOtp = async () => {
    setEmailBusy(true);
    setError('');
    try {
      await customerApi.sendEmailOtp(newEmail.trim());
      setEmailStep('otp');
      flash(`Verification code sent to ${newEmail.trim()}.`);
    } catch (e) {
      setError(e.message || 'Could not send email OTP.');
    } finally {
      setEmailBusy(false);
    }
  };

  const verifyEmailOtp = async () => {
    setEmailBusy(true);
    setError('');
    try {
      const r = await customerApi.verifyEmail(newEmail.trim(), emailOtp.trim());
      updateUser(r.data.user);
      setSummary((prev) => (prev ? { ...prev, user: r.data.user } : prev));
      setEmailStep('idle');
      setNewEmail('');
      setEmailOtp('');
      flash('Email address updated.');
    } catch (e) {
      setError(e.message || 'Invalid OTP.');
    } finally {
      setEmailBusy(false);
    }
  };

  const addPassenger = async (e) => {
    e.preventDefault();
    setItemBusy(true);
    setError('');
    try {
      await customerApi.createPassenger({
        name: paxForm.name.trim(),
        age: Number(paxForm.age),
        gender: paxForm.gender,
        isSelf: paxForm.isSelf,
      });
      setPaxForm({ name: '', age: '', gender: 'male', isSelf: false });
      const r = await customerApi.passengers();
      setPassengers(r.data.passengers || []);
      flash('Passenger saved.');
    } catch (e2) {
      setError(e2.message || 'Could not save passenger.');
    } finally {
      setItemBusy(false);
    }
  };

  const deletePassenger = async (id) => {
    setError('');
    try {
      await customerApi.removePassenger(id);
      setPassengers((prev) => prev.filter((p) => p._id !== id));
    } catch (e) {
      setError(e.message || 'Could not delete passenger.');
    }
  };

  const addAddress = async (e) => {
    e.preventDefault();
    setItemBusy(true);
    setError('');
    try {
      await customerApi.createAddress(addrForm);
      setAddrForm({ label: 'home', name: '', line1: '', landmark: '', city: '', state: '', pincode: '', isDefault: false });
      const r = await customerApi.addresses();
      setAddresses(r.data.addresses || []);
      flash('Address saved.');
    } catch (e2) {
      setError(e2.message || 'Could not save address.');
    } finally {
      setItemBusy(false);
    }
  };

  const deleteAddress = async (id) => {
    setError('');
    try {
      await customerApi.removeAddress(id);
      const r = await customerApi.addresses();
      setAddresses(r.data.addresses || []);
    } catch (e) {
      setError(e.message || 'Could not delete address.');
    }
  };

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '40px 20px' }}>
        <div className="skeleton" style={{ height: 400 }} />
      </div>
    );
  }

  const u = summary?.user || {};
  const fullName = [u.firstName, u.lastName].filter(Boolean).join(' ') || 'Traveller';

  return (
    <>
      <div className="page-hero" style={{ padding: '32px 0' }}>
        <div className="site-container profile-hero">
          <div className="profile-avatar-wrap">
            {u.profileImage ? (
              <img src={u.profileImage} alt={fullName} />
            ) : (
              <span>{(u.firstName?.[0] || u.email?.[0] || 'U').toUpperCase()}</span>
            )}
            <label className="avatar-upload-btn" title="Change photo">
              <Camera size={14} />
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhotoChange} />
            </label>
          </div>
          <div>
            <h1>{fullName}</h1>
            <p>{u.email || u.phone} • Member since {new Date(summary?.memberSince || Date.now()).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</p>
            {u.profileImage && (
              <button type="button" className="link-btn" style={{ color: '#fde68a', marginTop: 4 }} onClick={removePhoto}>
                Remove photo
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 24, paddingBottom: 64 }}>
        <div className="profile-stats-grid">
          <div className="site-card stat-tile"><span>Total trips</span><strong>{summary?.bookings?.all ?? 0}</strong></div>
          <div className="site-card stat-tile"><span>Upcoming</span><strong>{summary?.bookings?.upcoming ?? 0}</strong></div>
          <div className="site-card stat-tile"><span>Saved passengers</span><strong>{passengers.length}</strong></div>
          <div className="site-card stat-tile"><span>Total spent</span><strong>{inr(summary?.bookings?.totalSpent)}</strong></div>
        </div>

        <div className="pill-tabs" style={{ marginTop: 20 }}>
          <button type="button" className={`pill-tab${tab === 'info' ? ' active' : ''}`} onClick={() => setTab('info')}><UserRound size={14} /> Personal info</button>
          <button type="button" className={`pill-tab${tab === 'passengers' ? ' active' : ''}`} onClick={() => setTab('passengers')}><Users size={14} /> Saved passengers ({passengers.length})</button>
          <button type="button" className={`pill-tab${tab === 'addresses' ? ' active' : ''}`} onClick={() => setTab('addresses')}><MapPin size={14} /> Saved addresses ({addresses.length})</button>
          <button type="button" className={`pill-tab${tab === 'payments' ? ' active' : ''}`} onClick={() => setTab('payments')}><Receipt size={14} /> Payment history</button>
        </div>

        {error && <div className="msg error" style={{ marginBottom: 14 }}>{error}</div>}
        {msg && <div className="msg info" style={{ marginBottom: 14 }}>{msg}</div>}

        {tab === 'info' && (
          <div className="profile-two-col">
            <form className="site-card" style={{ padding: 24 }} onSubmit={saveInfo}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Personal information</h2>
              <div className="passenger-fields" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 14 }}>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>First name</label>
                  <input value={info.firstName} onChange={(e) => setInfo({ ...info, firstName: e.target.value })} required />
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Last name</label>
                  <input value={info.lastName} onChange={(e) => setInfo({ ...info, lastName: e.target.value })} />
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Mobile for bookings</label>
                  <input value={info.contactPhone} onChange={(e) => setInfo({ ...info, contactPhone: e.target.value })} placeholder="9876543210" />
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Gender</label>
                  <select className="form-control" style={{ height: 48 }} value={info.gender} onChange={(e) => setInfo({ ...info, gender: e.target.value })}>
                    <option value="">Prefer not to say</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Date of birth</label>
                  <input type="date" value={info.dateOfBirth} onChange={(e) => setInfo({ ...info, dateOfBirth: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn-site primary" style={{ marginTop: 18 }} disabled={savingInfo}>
                {savingInfo ? <Loader2 size={15} className="spin" /> : null} Save changes
              </button>
            </form>

            <div className="site-card" style={{ padding: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}><Mail size={17} style={{ verticalAlign: -3 }} /> Account email</h2>
              <p className="muted-p" style={{ marginTop: 4 }}>Current verified email: <strong>{u.email || 'Not set'}</strong></p>
              <div className="auth-field">
                <label>New email address</label>
                <input
                  type="email"
                  value={newEmail}
                  disabled={emailStep === 'otp'}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="newemail@example.com"
                />
              </div>
              {emailStep === 'otp' && (
                <div className="auth-field">
                  <label>6-digit verification OTP</label>
                  <input value={emailOtp} maxLength={6} onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ''))} placeholder="123456" />
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                {emailStep === 'idle' ? (
                  <button type="button" className="btn-site ghost" disabled={!newEmail.trim() || emailBusy} onClick={sendEmailOtp}>
                    Send OTP
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn-site primary" disabled={emailOtp.length !== 6 || emailBusy} onClick={verifyEmailOtp}>
                      Verify &amp; update
                    </button>
                    <button type="button" className="btn-site ghost" onClick={() => setEmailStep('idle')}>Cancel</button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'passengers' && (
          <div className="profile-two-col">
            <div className="site-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Frequent travellers</h2>
              {passengers.length ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  {passengers.map((p) => (
                    <div key={p._id} className="saved-row">
                      <div>
                        <strong>{p.name}</strong> {p.isSelf && <span className="cust-badge blue">Me</span>}
                        <div className="muted-p" style={{ fontSize: 13 }}>{p.age} yrs • {p.gender}</div>
                      </div>
                      <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => deletePassenger(p._id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-p">Save co-travellers here for 1-click checkout.</p>
              )}
            </div>

            <form className="site-card" style={{ padding: 22 }} onSubmit={addPassenger}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Add passenger</h2>
              <div className="auth-field">
                <label>Full name</label>
                <input value={paxForm.name} onChange={(e) => setPaxForm({ ...paxForm, name: e.target.value })} required />
              </div>
              <div className="passenger-fields" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 12 }}>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Age</label>
                  <input type="number" min={1} max={120} value={paxForm.age} onChange={(e) => setPaxForm({ ...paxForm, age: e.target.value })} required />
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Gender</label>
                  <select className="form-control" style={{ height: 48 }} value={paxForm.gender} onChange={(e) => setPaxForm({ ...paxForm, gender: e.target.value })}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <label className="check-row" style={{ marginTop: 14 }}>
                <input type="checkbox" checked={paxForm.isSelf} onChange={(e) => setPaxForm({ ...paxForm, isSelf: e.target.checked })} />
                <span>This is me</span>
              </label>
              <button type="submit" className="btn-site primary" style={{ marginTop: 16 }} disabled={itemBusy}>
                <Plus size={15} /> Save passenger
              </button>
            </form>
          </div>
        )}

        {tab === 'addresses' && (
          <div className="profile-two-col">
            <div className="site-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Saved addresses</h2>
              {addresses.length ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  {addresses.map((a) => (
                    <div key={a._id} className="saved-row">
                      <div>
                        <strong style={{ textTransform: 'capitalize' }}>{a.name || a.label}</strong>{' '}
                        {a.isDefault && <span className="cust-badge green">Default</span>}
                        <div className="muted-p" style={{ fontSize: 13 }}>
                          {a.line1}{a.landmark ? `, ${a.landmark}` : ''}, {a.city}{a.state ? `, ${a.state}` : ''}{a.pincode ? ` - ${a.pincode}` : ''}
                        </div>
                      </div>
                      <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => deleteAddress(a._id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-p">No saved addresses yet.</p>
              )}
            </div>

            <form className="site-card" style={{ padding: 22 }} onSubmit={addAddress}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Add address</h2>
              <div className="passenger-fields" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 12 }}>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Type</label>
                  <select className="form-control" style={{ height: 48 }} value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}>
                    <option value="home">Home</option>
                    <option value="work">Work</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Label name</label>
                  <input value={addrForm.name} onChange={(e) => setAddrForm({ ...addrForm, name: e.target.value })} placeholder="e.g. Parents' house" />
                </div>
              </div>
              <div className="auth-field">
                <label>Address line</label>
                <input value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} required />
              </div>
              <div className="passenger-fields" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 12 }}>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>City</label>
                  <input value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} required />
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>PIN code</label>
                  <input value={addrForm.pincode} maxLength={6} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '') })} />
                </div>
              </div>
              <label className="check-row" style={{ marginTop: 14 }}>
                <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} />
                <span>Set as default address</span>
              </label>
              <button type="submit" className="btn-site primary" style={{ marginTop: 16 }} disabled={itemBusy}>
                <Plus size={15} /> Save address
              </button>
            </form>
          </div>
        )}

        {tab === 'payments' && (
          <div className="site-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Payments &amp; refunds</h2>
              <div style={{ display: 'flex', gap: 16, fontSize: 13.5 }}>
                <span>Paid: <strong>{inr(paymentsData.summary?.totalPaid)}</strong></span>
                <span>Refunded: <strong style={{ color: 'var(--success)' }}>{inr(paymentsData.summary?.totalRefunded)}</strong></span>
              </div>
            </div>
            {paymentsData.items?.length ? (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Booking</th>
                      <th>Type</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentsData.items.map((p) => (
                      <tr key={p._id}>
                        <td>{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                        <td>
                          {p.booking ? `${p.booking.bookingNo} (${p.booking.fromCity} → ${p.booking.toCity})` : '—'}
                        </td>
                        <td>
                          <span className={`cust-badge ${p.kind === 'refund' ? 'green' : 'blue'}`}>{p.kind}</span>
                        </td>
                        <td style={{ textTransform: 'uppercase' }}>{p.method}</td>
                        <td><code>{p.reference || '—'}</code></td>
                        <td><strong>{inr(p.amount)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted-p">No payments recorded yet.</p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
