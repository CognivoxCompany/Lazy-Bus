import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Smartphone,
  KeyRound,
  Loader2,
  Bus,
  Ticket,
  BarChart3,
  Users,
  ArrowRight,
} from 'lucide-react';
import { BrandLogo } from '../../components/admin/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth.api';
import {
  googleSignInIdToken,
  sendPhoneOtp,
  confirmPhoneOtp,
  firebaseErrorMessage,
} from '../../utils/firebase';

export default function AdminLogin() {
  const [method, setMethod] = useState('email'); // email | phone
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const { completeLogin, logout, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && isAdmin) navigate('/admin/dashboard', { replace: true });
  }, [isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const switchMethod = (m) => {
    setMethod(m); setOtp(''); setOtpSent(false); setConfirmation(null); setError(''); setInfo('');
  };

  const run = async (fn) => {
    setBusy(true); setError(''); setInfo('');
    try { await fn(); } catch (e) { setError(e.code ? firebaseErrorMessage(e) : e.message); }
    finally { setBusy(false); }
  };

  // Admin panel: backend decides the role; non-admins are signed out again.
  const finishLogin = async (res) => {
    const user = completeLogin(res.data);
    if (user.role !== 'admin') {
      await logout();
      throw new Error('Ye account admin nahi hai. Admin panel sirf administrators ke liye hai.');
    }
    navigate('/admin/dashboard', { replace: true });
  };

  const normalizedPhone = () => {
    const digits = phone.replace(/\D/g, '');
    if (phone.trim().startsWith('+')) return `+${digits}`;
    return digits.length === 10 ? `+91${digits}` : `+${digits}`;
  };

  const sendOtp = () => run(async () => {
    if (method === 'email') {
      const r = await authApi.sendEmailOtp(email.trim());
      setCooldown(r.data?.resendAfterSeconds || 60);
      setInfo(`OTP ${email.trim()} par bhej diya gaya hai (5 min valid).`);
    } else {
      const conf = await sendPhoneOtp(normalizedPhone(), 'recaptcha-container');
      setConfirmation(conf);
      setCooldown(60);
      setInfo(`OTP ${normalizedPhone()} par SMS se bheja gaya hai.`);
    }
    setOtpSent(true);
  });

  const verifyOtp = (e) => {
    e.preventDefault();
    if (!otpSent) return sendOtp();
    return run(async () => {
      if (method === 'email') {
        await finishLogin(await authApi.verifyEmailOtp(email.trim(), otp.trim()));
      } else {
        const idToken = await confirmPhoneOtp(confirmation, otp.trim());
        await finishLogin(await authApi.firebaseLogin(idToken));
      }
    });
  };

  const googleLogin = () => run(async () => {
    const idToken = await googleSignInIdToken();
    await finishLogin(await authApi.firebaseLogin(idToken));
  });

  const features = [
    { icon: Ticket, title: 'Live Bookings', desc: 'Monitor PNRs, cancellations & instant refunds' },
    { icon: Bus, title: 'Fleet & Routes', desc: 'Manage 450+ buses, stations & schedules' },
    { icon: BarChart3, title: 'Smart Pricing', desc: 'Dynamic surge & rule-based fare control' },
    { icon: Users, title: 'Operators & Staff', desc: 'Drivers, conductors & operator payouts' },
  ];

  return (
    <div className="login-page">
      <div className="login-hero">
        <div>
          <BrandLogo />
          <h1 style={{ fontSize: 34, fontWeight: 800, marginTop: 34, lineHeight: 1.2 }}>
            Welcome to LazyBus
            <br />
            Admin Control Center
          </h1>
          <p style={{ color: '#dbeafe', fontSize: 15, marginTop: 12, maxWidth: 460, lineHeight: 1.6 }}>
            Manage bookings, bus operators, live seat inventory, dynamic pricing rules, and real-time revenue analytics from one unified dashboard.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 14,
              marginTop: 28,
            }}
          >
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  style={{
                    background: 'rgba(255, 255, 255, 0.11)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    borderRadius: 14,
                    padding: 15,
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      background: 'rgba(251, 191, 36, 0.2)',
                      color: '#fbbf24',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{f.title}</div>
                  <div style={{ fontSize: 12, color: '#dbeafe', marginTop: 3 }}>{f.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: 16,
            padding: '14px 18px',
            border: '1px solid rgba(255,255,255,0.18)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img
              src="/logo.jpeg"
              alt="LazyBus Coach"
              style={{ width: 54, height: 42, borderRadius: 10, objectFit: 'cover' }}
            />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Cognivox Technology Pvt. Ltd.</div>
              <div style={{ fontSize: 12, color: '#bfdbfe' }}>Enterprise Bus Operations Suite v2.4</div>
            </div>
          </div>
          <span
            style={{
              background: '#22c55e',
              color: '#ffffff',
              fontSize: 11.5,
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 99,
            }}
          >
            System Online
          </span>
        </div>
      </div>

      <div className="login-panel">
        <div className="login-card">
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: '#eaf1ff',
                color: '#1458e8',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}
            >
              <ShieldCheck size={28} />
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Admin Login</h2>
            <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 4 }}>
              Sign in with Email OTP, Mobile OTP or Google
            </p>
          </div>

          {/* Login method tabs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, background: '#f1f5f9', padding: 4, borderRadius: 10, marginBottom: 18 }}>
            {[{ key: 'email', label: 'Email OTP', Icon: Mail }, { key: 'phone', label: 'Mobile OTP', Icon: Smartphone }].map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => switchMethod(key)}
                style={{
                  border: 'none', borderRadius: 8, height: 36, cursor: 'pointer', fontWeight: 700, fontSize: 13,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  background: method === key ? '#ffffff' : 'transparent',
                  color: method === key ? '#1458e8' : '#64748b',
                  boxShadow: method === key ? '0 1px 3px rgba(15,23,42,0.12)' : 'none',
                }}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          <form onSubmit={verifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {method === 'email' ? (
              <div className="form-field">
                <label>Email Address</label>
                <div className="filter-input-wrap" style={{ height: 44 }}>
                  <Mail size={16} color="#64748b" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setOtpSent(false); }}
                    placeholder="admin@lazybus.in"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="form-field">
                <label>Mobile Number</label>
                <div className="filter-input-wrap" style={{ height: 44 }}>
                  <Smartphone size={16} color="#64748b" />
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>+91</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, '');
                      setPhone(d.length > 10 && d.startsWith('91') ? d.slice(-10) : d.slice(0, 10));
                      setOtpSent(false);
                    }}
                    autoComplete="tel-national"
                    required
                  />
                </div>
              </div>
            )}

            {otpSent && (
              <div className="form-field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Enter 6-digit OTP</span>
                  <button
                    type="button"
                    disabled={cooldown > 0 || busy}
                    onClick={sendOtp}
                    style={{ border: 'none', background: 'transparent', color: cooldown > 0 ? '#94a3b8' : '#1458e8', fontWeight: 600, cursor: cooldown > 0 ? 'default' : 'pointer', fontSize: 12.5 }}
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </label>
                <div className="filter-input-wrap" style={{ height: 44 }}>
                  <KeyRound size={16} color="#64748b" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    autoComplete="one-time-code"
                    autoFocus
                    required
                    style={{ letterSpacing: 6, fontWeight: 700 }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: 8, padding: '9px 12px', fontSize: 13 }}>
                {error}
              </div>
            )}
            {info && !error && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', borderRadius: 8, padding: '9px 12px', fontSize: 13 }}>
                {info}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={busy || (otpSent && otp.length !== 6)} style={{ height: 45, fontSize: 15, marginTop: 4, opacity: busy ? 0.75 : 1 }}>
              {busy ? <Loader2 size={17} className="spin" /> : null}
              <span>{otpSent ? 'Verify & Login' : 'Send OTP'}</span>
              {!busy && <ArrowRight size={17} />}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#94a3b8', fontSize: 12 }}>
              <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} /> OR <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
            </div>

            <button
              type="button"
              onClick={googleLogin}
              disabled={busy}
              style={{
                height: 45, borderRadius: 10, border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontWeight: 600, fontSize: 14, color: '#0f172a',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
              Continue with Google
            </button>
            <div id="recaptcha-container" />
          </form>

          <div
            style={{
              marginTop: 22,
              padding: '10px 14px',
              borderRadius: 10,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 12.5,
              fontWeight: 600,
              color: '#475569',
            }}
          >
            <ShieldCheck size={15} color="#16a34a" />
            <span>Authorized Admin Access Only</span>
          </div>
        </div>
      </div>
    </div>
  );
}
