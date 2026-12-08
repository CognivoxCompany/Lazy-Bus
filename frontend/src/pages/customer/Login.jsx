import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Loader2, ArrowRight, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth.api';
import { customerApi } from '../../api/public.api';
import { googleSignInIdToken, firebaseErrorMessage } from '../../utils/firebase';
import { usePageTitle } from '../../hooks/useSiteData';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Only same-site paths are allowed as the place to return to after login. */
function safeNext(v) {
  return v && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/login') ? v : '/';
}

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

export default function Login() {
  usePageTitle('Login');
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const refParam = params.get('ref');
  const navigate = useNavigate();
  const { user, completeLogin, updateUser } = useAuth();

  useEffect(() => {
    if (refParam) sessionStorage.setItem('lazybus_ref', refParam.trim().toUpperCase());
  }, [refParam]);

  const [step, setStep] = useState('email'); // email | otp | name
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);

  // Already signed in (e.g. opened /login from a bookmark): go on, unless we are asking for a name.
  useEffect(() => {
    if (user && step !== 'name') navigate(next, { replace: true });
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const run = async (fn) => {
    setBusy(true); setError(''); setInfo('');
    try { await fn(); } catch (e) { setError(e.code ? firebaseErrorMessage(e) : e.message); } finally { setBusy(false); }
  };

  const finish = async (res) => {
    const u = res.data.user;
    // New customers have no name yet: ask once, so tickets and support know who they are.
    if (u.role === 'customer' && !u.firstName) setStep('name');
    completeLogin(res.data);
    const pendingRef = sessionStorage.getItem('lazybus_ref');
    if (pendingRef && u.role === 'customer') {
      sessionStorage.removeItem('lazybus_ref');
      customerApi.applyReferral(pendingRef).catch(() => {});
    }
    if (!(u.role === 'customer' && !u.firstName)) navigate(next, { replace: true });
  };

  const sendOtp = () => run(async () => {
    const value = email.trim();
    if (!EMAIL_RE.test(value)) throw new Error('Enter a valid email address.');
    const r = await authApi.sendEmailOtp(value);
    setCooldown(r.data?.resendAfterSeconds || 60);
    setStep('otp');
    setOtp('');
    setInfo(`We sent a 6-digit code to ${value}. It is valid for 5 minutes.`);
  });

  const verify = () => run(async () => {
    if (otp.length !== 6) throw new Error('Enter the 6-digit code.');
    finish(await authApi.verifyEmailOtp(email.trim(), otp));
  });

  const google = () => run(async () => {
    const idToken = await googleSignInIdToken();
    finish(await authApi.firebaseLogin(idToken));
  });

  const saveName = () => run(async () => {
    if (!first.trim()) throw new Error('Enter your first name.');
    const r = await customerApi.updateProfile({ firstName: first.trim(), lastName: last.trim() });
    updateUser(r.data.user);
    navigate(next, { replace: true });
  });

  const submit = (e) => {
    e.preventDefault();
    if (step === 'email') sendOtp();
    else if (step === 'otp') verify();
    else saveName();
  };

  return (
    <div className="auth-wrap">
      <div className="site-card auth-card">
        {step === 'name' ? (
          <>
            <h1>Welcome to LazyBus! 👋</h1>
            <p className="sub">Tell us your name. It goes on your tickets and helps our support team.</p>
          </>
        ) : (
          <>
            <h1>Login / Sign up</h1>
            <p className="sub">Use an email code or Google. New here? Your account is created automatically.</p>
          </>
        )}

        <form onSubmit={submit} noValidate>
          {step === 'name' && (
            <>
              <div className="auth-field">
                <label htmlFor="first">First name</label>
                <input id="first" value={first} onChange={(e) => setFirst(e.target.value)} maxLength={60} autoComplete="given-name" autoFocus />
              </div>
              <div className="auth-field">
                <label htmlFor="last">Last name <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>(optional)</span></label>
                <input id="last" value={last} onChange={(e) => setLast(e.target.value)} maxLength={60} autoComplete="family-name" />
              </div>
            </>
          )}

          {step !== 'name' && (
            <div className="auth-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email" type="email" value={email} autoComplete="email" placeholder="you@example.com"
                disabled={step === 'otp'} autoFocus
                onChange={(e) => setEmail(e.target.value)}
              />
              {step === 'otp' && (
                <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => { setStep('email'); setInfo(''); setError(''); }}>
                  Change email
                </button>
              )}
            </div>
          )}

          {step === 'otp' && (
            <div className="auth-field">
              <label htmlFor="otp" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Enter OTP</span>
                <button type="button" className="link-btn" disabled={cooldown > 0 || busy} onClick={sendOtp}>
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </label>
              <input
                id="otp" className="otp-input" inputMode="numeric" maxLength={6} value={otp} autoComplete="one-time-code" autoFocus
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          )}

          {error && <div className="msg error" role="alert">{error}</div>}
          {info && !error && <div className="msg info">{info}</div>}

          <button type="submit" className="btn-site primary block" style={{ marginTop: 18, height: 48 }} disabled={busy}>
            {busy ? <Loader2 size={17} className="spin" /> : step === 'name' ? <UserRound size={17} /> : <Mail size={17} />}
            {step === 'email' ? 'Send OTP' : step === 'otp' ? 'Verify & continue' : 'Save & continue'}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>

        {step === 'name' ? (
          <button type="button" className="link-btn" style={{ marginTop: 14 }} onClick={() => navigate(next, { replace: true })}>Skip for now</button>
        ) : (
          <>
            <div className="divider">OR</div>
            <button type="button" className="btn-site ghost block" style={{ height: 48 }} onClick={google} disabled={busy}>
              <GoogleIcon /> Continue with Google
            </button>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 18, lineHeight: 1.6, textAlign: 'center' }}>
              By continuing you agree to our <Link to="/terms" style={{ color: 'var(--primary)', fontWeight: 600 }}>Terms</Link> and{' '}
              <Link to="/privacy" style={{ color: 'var(--primary)', fontWeight: 600 }}>Privacy policy</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
