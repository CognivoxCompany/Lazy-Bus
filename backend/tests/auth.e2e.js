/**
 * End-to-end auth test suite against REAL services (MongoDB Atlas, Firebase Auth, Gmail SMTP).
 * Starts the actual Express app on an ephemeral port and calls it over HTTP – exactly what
 * Postman does. Every test user it creates (Mongo + Firebase) is removed at the end.
 *
 * Run:  npm run test:auth
 *
 * Notes:
 *  - Firebase ID tokens are obtained by minting a custom token for a real Firebase user
 *    (with phone/email attributes) and exchanging it via the Identity Toolkit REST API.
 *    This requires ALLOW_FIREBASE_CUSTOM_TOKENS (set below, non-production only).
 *  - OTP values are never readable via the API; for verify tests the suite stores a known
 *    OTP hash directly in MongoDB using the same hashing function as the service.
 */
process.env.ALLOW_FIREBASE_CUSTOM_TOKENS = 'true';
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const mongoose = require('mongoose');
const jsonwebtoken = require('jsonwebtoken');
const env = require('../src/config/env');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const Otp = require('../src/models/Otp');
const Session = require('../src/models/Session');
const { hashOtp } = require('../src/services/otp.service');
const { firebaseAuth } = require('../src/services/auth.service');

const RUN = Date.now().toString(36);
const results = [];
const fbUids = [];
const testEmails = [];
let BASE;
let API_KEY;

function firebaseWebApiKey() {
  if (process.env.FIREBASE_WEB_API_KEY) return process.env.FIREBASE_WEB_API_KEY;
  const f = path.resolve(__dirname, '../../frontend/.env');
  const m = fs.existsSync(f) && fs.readFileSync(f, 'utf8').match(/AIza[0-9A-Za-z_-]{20,}/);
  if (!m) throw new Error('Firebase Web API key not found (set FIREBASE_WEB_API_KEY).');
  return m[0];
}

async function call(method, url, { body, token, raw } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, { method, headers, body: raw !== undefined ? raw : body ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await res.json(); } catch (_) { /* empty */ }
  return { status: res.status, body: json };
}

async function test(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
    console.log(`PASS  ${name}${detail ? `  -> ${detail}` : ''}`);
  } catch (e) {
    results.push({ name, ok: false, detail: e.message });
    console.log(`FAIL  ${name}  -> ${e.message}`);
  }
}

function expect(cond, msg) { if (!cond) throw new Error(msg); }
function expectStatus(r, code) {
  expect(r.status === code, `expected HTTP ${code}, got ${r.status}: ${JSON.stringify(r.body)}`);
}

async function firebaseIdToken({ phoneNumber, email, displayName }) {
  const user = await firebaseAuth().createUser({ phoneNumber, email, emailVerified: Boolean(email), displayName });
  fbUids.push(user.uid);
  const custom = await firebaseAuth().createCustomToken(user.uid);
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  const j = await r.json();
  if (!j.idToken) throw new Error(`Firebase token exchange failed: ${JSON.stringify(j.error || j)}`);
  return { idToken: j.idToken, uid: user.uid };
}

async function seedOtp(email, otp, { expired = false } = {}) {
  await Otp.updateMany({ email, consumedAt: null }, { $set: { consumedAt: new Date() } });
  return Otp.create({ email, otpHash: hashOtp(email, otp), expiresAt: new Date(Date.now() + (expired ? -60_000 : 300_000)) });
}

const randPhone = () => `+1555${Math.floor(1000000 + Math.random() * 8999999)}`;
const mail = (tag) => { const e = `lazybus.test.${tag}.${RUN}@example.com`; testEmails.push(e); return e; };

async function main() {
  await connectDB(mongoose);
  await Promise.all([User.syncIndexes(), Otp.syncIndexes(), Session.syncIndexes()]);
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  API_KEY = firebaseWebApiKey();
  console.log(`Running auth E2E (run id ${RUN}) against ${BASE}\n`);

  const tokens = {};
  const phoneA = randPhone();

  // ---------- Health ----------
  await test('GET /api/health', async () => {
    const r = await call('GET', '/health');
    expectStatus(r, 200); expect(r.body.data.database === 'connected', 'db not connected');
    return 'database connected';
  });

  // ---------- Firebase phone ----------
  let phoneUser;
  await test('New customer phone authentication (Firebase)', async () => {
    phoneUser = await firebaseIdToken({ phoneNumber: phoneA });
    const r = await call('POST', '/auth/firebase', { body: { idToken: phoneUser.idToken, role: 'admin' } });
    expectStatus(r, 201);
    const u = r.body.data.user;
    expect(u.role === 'customer', 'role should be customer even when role=admin is sent');
    expect(u.phone === phoneA && u.isPhoneVerified, 'phone not stored/verified');
    expect(u.authProviders.includes('phone'), 'provider missing');
    expect(r.body.data.token, 'no token');
    tokens.phone = r.body.data.token;
    return `201, role=${u.role}, isNewUser=${r.body.data.isNewUser}, injected role ignored`;
  });

  await test('Existing customer phone authentication (no duplicate)', async () => {
    const r = await call('POST', '/auth/firebase', { body: { idToken: phoneUser.idToken } });
    expectStatus(r, 200);
    expect(r.body.data.isNewUser === false, 'should be existing');
    const count = await User.countDocuments({ phone: phoneA });
    expect(count === 1, `expected 1 user with phone, got ${count}`);
    return '200, isNewUser=false, 1 user document';
  });

  await test('Invalid Firebase ID token', async () => {
    const r = await call('POST', '/auth/firebase', { body: { idToken: 'eyJhbGciOiJSUzI1NiJ9.invalid.token-signature-value' } });
    expectStatus(r, 401); return r.body.message;
  });

  await test('Firebase endpoint validation (missing idToken)', async () => {
    const r = await call('POST', '/auth/firebase', { body: {} });
    expectStatus(r, 400); return JSON.stringify(r.body.details);
  });

  // ---------- Google ----------
  const googleEmail = mail('google');
  await test('Google authentication with valid Firebase ID token', async () => {
    const g = await firebaseIdToken({ email: googleEmail, displayName: 'Gita Google' });
    const r = await call('POST', '/auth/firebase', { body: { idToken: g.idToken } });
    expectStatus(r, 201);
    const u = r.body.data.user;
    expect(u.email === googleEmail && u.isEmailVerified, 'email not verified/stored');
    expect(u.authProviders.includes('google') && u.firstName === 'Gita', 'google provider/name missing');
    tokens.google = r.body.data.token;
    return `201, provider=google, name=${u.firstName} ${u.lastName}`;
  });

  // ---------- Email OTP ----------
  await test('POST /auth/email-otp/send – real Gmail SMTP delivery', async () => {
    const r = await call('POST', '/auth/email-otp/send', { body: { email: env.smtp.user } });
    expectStatus(r, 200);
    expect(!JSON.stringify(r.body).match(/\b\d{6}\b/), 'OTP leaked in response');
    const stored = await Otp.findOne({ email: env.smtp.user.toLowerCase() }).sort({ createdAt: -1 }).select('+otpHash').lean();
    expect(stored && /^[a-f0-9]{64}$/.test(stored.otpHash), 'OTP not stored hashed');
    const ttl = (new Date(stored.expiresAt) - new Date(stored.createdAt)) / 1000;
    expect(Math.abs(ttl - 300) < 2, `expiry ${ttl}s != 300s`);
    return `200, email delivered via SMTP, stored as HMAC-SHA256, expiry=${Math.round(ttl)}s, no OTP in response`;
  });

  await test('Resend cooldown (60s)', async () => {
    const r = await call('POST', '/auth/email-otp/send', { body: { email: env.smtp.user } });
    expectStatus(r, 429); return r.body.message;
  });

  await test('OTP send validation (invalid email)', async () => {
    const r = await call('POST', '/auth/email-otp/send', { body: { email: 'not-an-email' } });
    expectStatus(r, 400); return r.body.details.email;
  });

  const newEmail = mail('newcust');
  await test('New customer email OTP registration', async () => {
    await seedOtp(newEmail, '482915');
    const r = await call('POST', '/auth/email-otp/verify', { body: { email: newEmail.toUpperCase(), otp: '482915', role: 'admin' } });
    expectStatus(r, 201);
    const u = r.body.data.user;
    expect(u.role === 'customer' && u.isEmailVerified && u.status === 'active', 'bad new user');
    tokens.email = r.body.data.token;
    return `201, role=${u.role}, status=${u.status}`;
  });

  await test('Reused OTP rejected', async () => {
    const r = await call('POST', '/auth/email-otp/verify', { body: { email: newEmail, otp: '482915' } });
    expectStatus(r, 400); return r.body.message;
  });

  await test('Existing customer email OTP login', async () => {
    await seedOtp(newEmail, '113355');
    const r = await call('POST', '/auth/email-otp/verify', { body: { email: newEmail, otp: '113355' } });
    expectStatus(r, 200);
    expect(r.body.data.isNewUser === false, 'should be existing');
    expect((await User.countDocuments({ email: newEmail })) === 1, 'duplicate user');
    return '200, isNewUser=false';
  });

  await test('Invalid OTP + max 5 attempts', async () => {
    const e = mail('attempts');
    await seedOtp(e, '777777');
    const msgs = [];
    for (let i = 0; i < 5; i += 1) {
      const r = await call('POST', '/auth/email-otp/verify', { body: { email: e, otp: '000000' } });
      expectStatus(r, 400); msgs.push(r.body.message);
    }
    const r6 = await call('POST', '/auth/email-otp/verify', { body: { email: e, otp: '777777' } });
    expectStatus(r6, 400);
    return `1st: "${msgs[0]}" | 5th: "${msgs[4]}" | correct OTP after lockout -> 400`;
  });

  await test('Expired OTP rejected', async () => {
    const e = mail('expired');
    await seedOtp(e, '246810', { expired: true });
    const r = await call('POST', '/auth/email-otp/verify', { body: { email: e, otp: '246810' } });
    expectStatus(r, 400); return r.body.message;
  });

  await test('OTP rate limiting (express-rate-limit, 5 per 15 min per IP+email)', async () => {
    const statuses = [];
    let last;
    for (let i = 0; i < 4; i += 1) {
      last = await call('POST', '/auth/email-otp/send', { body: { email: env.smtp.user } });
      statuses.push(last.status);
    }
    expect(last.status === 429 && /15 minutes/.test(last.body.message), `limiter not hit: ${JSON.stringify(last.body)}`);
    return `statuses=${statuses.join(',')} last="${last.body.message}"`;
  });

  // ---------- Admin ----------
  const adminEmail = mail('admin');
  await test('Admin seed script (CLI, no HTTP endpoint)', async () => {
    const out = execFileSync(process.execPath, [path.resolve(__dirname, '../scripts/seedAdmin.js'), '--email', adminEmail, '--first', 'Admin', '--last', 'Test'], { encoding: 'utf8' });
    const u = await User.findOne({ email: adminEmail });
    expect(u && u.role === 'admin', 'admin not created');
    return out.trim();
  });

  await test('Admin email OTP login', async () => {
    await seedOtp(adminEmail, '908172');
    const r = await call('POST', '/auth/email-otp/verify', { body: { email: adminEmail, otp: '908172' } });
    expectStatus(r, 200);
    expect(r.body.message === 'Login successful' && r.body.data.user.role === 'admin', 'not admin');
    tokens.admin = r.body.data.token;
    return `200, role=admin, status=${r.body.data.user.status}`;
  });

  await test('Admin Google login keeps admin role (no overwrite)', async () => {
    const g = await firebaseIdToken({ email: adminEmail, displayName: 'Someone Else' });
    const r = await call('POST', '/auth/firebase', { body: { idToken: g.idToken } });
    expectStatus(r, 200);
    expect(r.body.data.user.role === 'admin' && r.body.data.user.firstName === 'Admin', 'role/name overwritten');
    return `200, role=admin, providers=${r.body.data.user.authProviders.join('+')}`;
  });

  await test('Admin accessing admin endpoint', async () => {
    const r = await call('GET', '/admin/dashboard-access', { token: tokens.admin });
    expectStatus(r, 200); return r.body.message;
  });

  await test('Admin accessing customer endpoint', async () => {
    const r = await call('GET', '/customer/dashboard-access', { token: tokens.admin });
    expectStatus(r, 403); return r.body.message;
  });

  await test('Customer accessing admin endpoint', async () => {
    const r = await call('GET', '/admin/dashboard-access', { token: tokens.email });
    expectStatus(r, 403); return r.body.message;
  });

  await test('Customer accessing customer endpoint', async () => {
    const r = await call('GET', '/customer/dashboard-access', { token: tokens.phone });
    expectStatus(r, 200); return r.body.message;
  });

  await test('Role from DB, not JWT (customer promoted in DB -> admin access)', async () => {
    const google = await User.findOne({ email: googleEmail });
    const before = await call('GET', '/admin/dashboard-access', { token: tokens.google });
    google.role = 'admin'; await google.save();
    const after = await call('GET', '/admin/dashboard-access', { token: tokens.google });
    google.role = 'customer'; await google.save();
    expectStatus(before, 403); expectStatus(after, 200);
    return 'same JWT: 403 before promotion, 200 after';
  });

  // ---------- Duplicates / linking ----------
  await test('Duplicate email prevented (unique index)', async () => {
    try { await User.create({ email: newEmail, isEmailVerified: true }); } catch (e) {
      expect(e.code === 11000, e.message); return 'E11000 duplicate key on email';
    }
    throw new Error('duplicate email insert succeeded');
  });

  await test('Duplicate phone prevented (unique index)', async () => {
    try { await User.create({ phone: phoneA, isPhoneVerified: true }); } catch (e) {
      expect(e.code === 11000, e.message); return 'E11000 duplicate key on phone';
    }
    throw new Error('duplicate phone insert succeeded');
  });

  await test('Conflicting identities (phone of user A + email of user B) -> 409, no auto-merge', async () => {
    const phoneB = randPhone();
    const p = await firebaseIdToken({ phoneNumber: phoneB });
    expectStatus(await call('POST', '/auth/firebase', { body: { idToken: p.idToken } }), 201);
    await firebaseAuth().deleteUser(p.uid);
    const both = await firebaseIdToken({ phoneNumber: phoneB, email: newEmail });
    const r = await call('POST', '/auth/firebase', { body: { idToken: both.idToken } });
    expectStatus(r, 409); return r.body.message;
  });

  await test('Secure linking: Google with verified email links to existing email-OTP account', async () => {
    const e = mail('link');
    await seedOtp(e, '135790');
    const r1 = await call('POST', '/auth/email-otp/verify', { body: { email: e, otp: '135790' } });
    expectStatus(r1, 201);
    const g = await firebaseIdToken({ email: e, displayName: 'Linky User' });
    const r2 = await call('POST', '/auth/firebase', { body: { idToken: g.idToken } });
    expectStatus(r2, 200);
    expect(r2.body.data.user.id === r1.body.data.user.id, 'different account created');
    return `same user id, providers=${r2.body.data.user.authProviders.join('+')}`;
  });

  // ---------- Profile / JWT ----------
  await test('User profile retrieval GET /auth/me', async () => {
    const r = await call('GET', '/auth/me', { token: tokens.email });
    expectStatus(r, 200);
    expect(r.body.data.user.email === newEmail && !('otpHash' in r.body.data.user), 'bad profile');
    return `email=${r.body.data.user.email}, role=${r.body.data.user.role}`;
  });

  await test('Missing JWT', async () => {
    const r = await call('GET', '/auth/me'); expectStatus(r, 401); return r.body.message;
  });

  await test('Tampered JWT', async () => {
    const r = await call('GET', '/auth/me', { token: `${tokens.email.slice(0, -3)}abc` }); expectStatus(r, 401); return r.body.message;
  });

  await test('Expired JWT', async () => {
    const u = await User.findOne({ email: newEmail });
    const s = await Session.create({ user: u._id, provider: 'email', expiresAt: new Date(Date.now() + 60_000) });
    const expired = jsonwebtoken.sign({ sid: String(s._id) }, env.jwt.secret, {
      subject: String(u._id), expiresIn: -10, issuer: env.jwt.issuer, audience: env.jwt.audience,
    });
    const r = await call('GET', '/auth/me', { token: expired }); expectStatus(r, 401); return r.body.message;
  });

  await test('Logout and revoked session', async () => {
    const r1 = await call('POST', '/auth/logout', { token: tokens.email });
    expectStatus(r1, 200);
    const r2 = await call('GET', '/auth/me', { token: tokens.email });
    expectStatus(r2, 401);
    const other = await call('GET', '/auth/me', { token: tokens.phone });
    expectStatus(other, 200);
    return `logout 200; same token -> 401 "${r2.body.message}"; other sessions unaffected`;
  });

  await test('Blocked account (existing token + new login)', async () => {
    await User.updateOne({ phone: phoneA }, { $set: { status: 'blocked' } });
    const r1 = await call('GET', '/auth/me', { token: tokens.phone });
    const r2 = await call('POST', '/auth/firebase', { body: { idToken: phoneUser.idToken } });
    await User.updateOne({ email: newEmail }, { $set: { status: 'blocked' } });
    await seedOtp(newEmail, '999111');
    const r3 = await call('POST', '/auth/email-otp/verify', { body: { email: newEmail, otp: '999111' } });
    expectStatus(r1, 403); expectStatus(r2, 403); expectStatus(r3, 403);
    return 'protected route 403, Firebase login 403, email OTP login 403';
  });

  await test('Malformed JSON body', async () => {
    const r = await call('POST', '/auth/email-otp/send', { raw: '{bad json' }); expectStatus(r, 400); return r.body.message;
  });

  await test('Unknown route', async () => {
    const r = await call('GET', '/does-not-exist'); expectStatus(r, 404); return r.body.message;
  });

  // ---------- Cleanup ----------
  server.close();
  const users = await User.find({ $or: [{ email: { $in: testEmails } }, { phone: /^\+1555/ , createdAt: { $gte: new Date(Date.now() - 3600_000) } }, { firebaseUid: { $in: fbUids } }] }).select('_id');
  const ids = users.map((u) => u._id);
  await Promise.all([
    User.deleteMany({ _id: { $in: ids } }),
    Session.deleteMany({ user: { $in: ids } }),
    Otp.deleteMany({ email: { $in: testEmails } }),
  ]);
  for (const uid of fbUids) { try { await firebaseAuth().deleteUser(uid); } catch (_) { /* already gone */ } }
  console.log(`\nCleanup: removed ${ids.length} test users and ${fbUids.length} Firebase test accounts.`);

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nRESULT: ${results.length - failed}/${results.length} passed`);
  fs.writeFileSync(path.resolve(__dirname, 'auth.e2e.results.json'), JSON.stringify({ runAt: new Date().toISOString(), results }, null, 2));
  await mongoose.connection.close();
  process.exit(failed ? 1 : 0);
}

main().catch(async (e) => {
  console.error('Fatal:', e.message);
  for (const uid of fbUids) { try { await firebaseAuth().deleteUser(uid); } catch (_) { /* ignore */ } }
  process.exit(1);
});
