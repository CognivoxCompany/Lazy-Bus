import React, { useEffect, useRef, useState } from 'react';
import { User, Mail, Phone, Camera, Trash2, Save, ShieldCheck, Loader2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAdminData } from '../../context/AdminDataContext';
import { profileApi } from '../../api/profile.api';
import { sendPhoneOtp, confirmPhoneOtp, firebaseSignOut, firebaseErrorMessage } from '../../utils/firebase';
import { getInitials } from '../../utils/formatters';

const MAX_PHOTO = 2 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const toE164 = (raw) => {
  const digits = raw.replace(/\D/g, '');
  if (raw.trim().startsWith('+')) return `+${digits}`;
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
};

function Alert({ kind = 'error', children }) {
  if (!children) return null;
  const s = kind === 'error'
    ? { background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c' }
    : { background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d' };
  return <div style={{ ...s, borderRadius: 10, padding: '9px 12px', fontSize: 13 }}>{children}</div>;
}

function VerifiedTag({ ok }) {
  return ok ? (
    <span className="status-badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <ShieldCheck size={12} /> Verified
    </span>
  ) : (
    <span className="status-badge badge-warning">Not added</span>
  );
}

/** Two-step "enter value → enter OTP" editor shared by email and phone. */
function OtpChangeBox({ label, placeholder, inputMode, onSend, onVerify, onCancel, children }) {
  const [value, setValue] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { await fn(); } catch (e) { setError(e.message || 'Kuch galat ho gaya.'); } finally { setBusy(false); }
  };

  return (
    <div style={{ marginTop: 12, padding: 14, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="form-field">
        <label>{label}</label>
        <input className="form-control" value={value} placeholder={placeholder} inputMode={inputMode}
          disabled={sent || busy} onChange={(e) => setValue(e.target.value)} />
      </div>
      {sent && (
        <div className="form-field">
          <label>6-digit OTP</label>
          <input className="form-control" value={otp} inputMode="numeric" maxLength={6} placeholder="••••••"
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} autoFocus />
        </div>
      )}
      <Alert>{error}</Alert>
      <Alert kind="info">{info}</Alert>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {!sent ? (
          <button className="btn btn-primary btn-sm" disabled={busy || !value.trim()}
            onClick={() => run(async () => { setInfo(await onSend(value.trim())); setSent(true); })}>
            {busy && <Loader2 size={14} className="spin" />} Send OTP
          </button>
        ) : (
          <>
            <button className="btn btn-success btn-sm" disabled={busy || otp.length !== 6}
              onClick={() => run(() => onVerify(value.trim(), otp))}>
              {busy && <Loader2 size={14} className="spin" />} Verify &amp; Save
            </button>
            <button className="btn btn-outline btn-sm" disabled={busy}
              onClick={() => { setSent(false); setOtp(''); setInfo(''); }}>
              Change {label.toLowerCase()}
            </button>
          </>
        )}
        <button className="btn btn-outline btn-sm" disabled={busy} onClick={onCancel}><X size={14} /> Cancel</button>
      </div>
      {children}
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { notify } = useAdminData();
  const fileRef = useRef(null);
  const confirmationRef = useRef(null);

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [editing, setEditing] = useState(null); // 'email' | 'phone' | null

  // Always show the server's copy, not just what was cached at login.
  useEffect(() => {
    profileApi.get().then((r) => updateUser(r.data.user)).catch(() => {});
  }, [updateUser]);

  useEffect(() => {
    setFirstName(user?.firstName || '');
    setLastName(user?.lastName || '');
  }, [user?.firstName, user?.lastName]);

  if (!user) return null;

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Admin';
  const nameDirty = firstName.trim() !== (user.firstName || '') || lastName.trim() !== (user.lastName || '');

  const saveName = async () => {
    setSavingName(true);
    setNameError('');
    try {
      const r = await profileApi.update({ firstName: firstName.trim(), lastName: lastName.trim() });
      updateUser(r.data.user);
      notify('Profile updated');
    } catch (e) {
      setNameError(e.message);
    } finally {
      setSavingName(false);
    }
  };

  const onPickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError('');
    if (!PHOTO_TYPES.includes(file.type)) return setPhotoError('Sirf JPG, PNG ya WEBP photo chalegi.');
    if (file.size > MAX_PHOTO) return setPhotoError('Photo 2 MB se chhoti honi chahiye.');
    setPhotoBusy(true);
    try {
      const r = await profileApi.uploadPhoto(file);
      updateUser(r.data.user);
      notify('Profile photo updated');
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const r = await profileApi.removePhoto();
      updateUser(r.data.user);
      notify('Profile photo removed');
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const sendEmail = async (email) => {
    const r = await profileApi.sendEmailOtp(email);
    return `OTP ${email} par bheja gaya hai. ${Math.round((r.data?.expiresInSeconds || 300) / 60)} minute me expire hoga.`;
  };
  const verifyEmail = async (email, otp) => {
    const r = await profileApi.verifyEmail(email, otp);
    updateUser(r.data.user);
    setEditing(null);
    notify('Email address updated');
  };

  const sendPhone = async (raw) => {
    const phone = toE164(raw);
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error('Valid mobile number daalein, jaise 9876543210.');
    try {
      confirmationRef.current = await sendPhoneOtp(phone, 'profile-recaptcha');
    } catch (e) {
      throw new Error(firebaseErrorMessage(e));
    }
    return `OTP ${phone} par SMS se bheja gaya hai.`;
  };
  const verifyPhone = async (_raw, otp) => {
    let idToken;
    try {
      idToken = await confirmPhoneOtp(confirmationRef.current, otp);
    } catch (e) {
      throw new Error(firebaseErrorMessage(e));
    }
    try {
      const r = await profileApi.changePhone(idToken);
      updateUser(r.data.user);
      setEditing(null);
      notify('Mobile number updated');
    } finally {
      firebaseSignOut();
    }
  };

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Account</span><span>&gt;</span><strong>Admin Profile</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><User size={22} /></div>
          <div>
            <h1 className="page-title">Admin Profile</h1>
            <p className="page-subtitle">Apna naam, photo, email aur mobile number manage karein.</p>
          </div>
        </div>
      </div>

      <div className="profile-grid">
        {/* Photo card */}
        <div className="card">
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center', padding: 24 }}>
            <div style={{ position: 'relative', width: 120, height: 120 }}>
              {user.profileImage ? (
                <img src={user.profileImage} alt={fullName} referrerPolicy="no-referrer"
                  style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '3px solid #eaf1ff' }} />
              ) : (
                <div className="avatar-circle" style={{ width: 120, height: 120, fontSize: 38 }}>{getInitials(fullName)}</div>
              )}
              {photoBusy && (
                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Loader2 size={28} color="#fff" className="spin" />
                </div>
              )}
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>{fullName}</div>
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2, textTransform: 'capitalize' }}>{user.role} • {user.status}</div>
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPickPhoto} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-sm" disabled={photoBusy} onClick={() => fileRef.current?.click()}>
                <Camera size={14} /> {user.profileImage ? 'Change photo' : 'Upload photo'}
              </button>
              {user.profileImage && (
                <button className="btn btn-danger-outline btn-sm" disabled={photoBusy} onClick={removePhoto}>
                  <Trash2 size={14} /> Remove
                </button>
              )}
            </div>
            <div style={{ fontSize: 11.5, color: '#94a3b8' }}>JPG, PNG ya WEBP • max 2 MB</div>
            <Alert>{photoError}</Alert>
          </div>
        </div>

        {/* Details card */}
        <div className="card" style={{ minWidth: 0 }}>
          <div className="card-header"><div className="card-title">Personal Details</div></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="form-grid">
              <div className="form-field">
                <label>First Name *</label>
                <input className="form-control" value={firstName} maxLength={60} onChange={(e) => setFirstName(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Last Name</label>
                <input className="form-control" value={lastName} maxLength={60} onChange={(e) => setLastName(e.target.value)} />
              </div>
            </div>
            <Alert>{nameError}</Alert>
            <div>
              <button className="btn btn-primary" disabled={!nameDirty || savingName || !firstName.trim()} onClick={saveName}>
                {savingName ? <Loader2 size={16} className="spin" /> : <Save size={16} />} Save Name
              </button>
            </div>

            <div style={{ height: 1, background: '#e2e8f0' }} />

            {/* Email */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Mail size={18} color="#1458e8" />
                  <div>
                    <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>Email Address</div>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>{user.email || '—'}</div>
                  </div>
                  <VerifiedTag ok={Boolean(user.email && user.isEmailVerified)} />
                </div>
                {editing !== 'email' && (
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing('email')}>
                    {user.email ? 'Change email' : 'Add email'}
                  </button>
                )}
              </div>
              {editing === 'email' && (
                <OtpChangeBox label="New Email" placeholder="name@company.com" inputMode="email"
                  onSend={sendEmail} onVerify={verifyEmail} onCancel={() => setEditing(null)} />
              )}
            </div>

            {/* Phone */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Phone size={18} color="#1458e8" />
                  <div>
                    <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>Mobile Number</div>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>{user.phone || '—'}</div>
                  </div>
                  <VerifiedTag ok={Boolean(user.phone && user.isPhoneVerified)} />
                </div>
                {editing !== 'phone' && (
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing('phone')}>
                    {user.phone ? 'Change number' : 'Add number'}
                  </button>
                )}
              </div>
              {editing === 'phone' && (
                <OtpChangeBox label="New Mobile Number" placeholder="9876543210" inputMode="tel"
                  onSend={sendPhone} onVerify={verifyPhone} onCancel={() => setEditing(null)}>
                  <div id="profile-recaptcha" />
                </OtpChangeBox>
              )}
            </div>

            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              Email ya mobile badalne ke liye naye email/number par OTP verify karna zaroori hai. Login bhi isi naye email/number se hoga.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
