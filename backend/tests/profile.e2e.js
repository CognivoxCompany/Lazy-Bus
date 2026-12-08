/**
 * Admin profile E2E against REAL services (MongoDB, Cloudinary, Firebase Auth).
 * Starts the Express app on an ephemeral port and calls it over HTTP.
 * Every user, session, OTP, Firebase user and Cloudinary image it creates is removed at the end.
 *
 * Run:  npm run test:profile
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const mongoose = require('mongoose');
const cloudinary = require('cloudinary').v2;
const { connectDB } = require('../src/config/db');
const { configureCloudinary } = require('../src/config/cloudinary');
const app = require('../src/app');
const User = require('../src/models/User');
const Otp = require('../src/models/Otp');
const Session = require('../src/models/Session');
const { hashOtp } = require('../src/services/otp.service');
const { firebaseAuth, issueSession } = require('../src/services/auth.service');

const RUN = Date.now().toString(36);
const results = [];
const fbUids = [];
const userIds = [];
const publicIds = new Set();
let BASE;
let API_KEY;

function firebaseWebApiKey() {
  if (process.env.FIREBASE_WEB_API_KEY) return process.env.FIREBASE_WEB_API_KEY;
  const f = path.resolve(__dirname, '../../frontend/.env');
  const m = fs.existsSync(f) && fs.readFileSync(f, 'utf8').match(/AIza[0-9A-Za-z_-]{20,}/);
  if (!m) throw new Error('Firebase Web API key not found (set FIREBASE_WEB_API_KEY).');
  return m[0];
}

async function call(method, url, { body, token, form } = {}) {
  const headers = {};
  if (!form) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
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

/** Builds a real solid-colour PNG (no image library needed). */
function makePng(size, [r, g, b]) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array(size).fill([r, g, b]).flat())]);
  const raw = Buffer.concat(Array(size).fill(row));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function photoForm(buffer, type, filename) {
  const form = new FormData();
  form.append('photo', new Blob([buffer], { type }), filename);
  return form;
}

async function cloudinaryExists(publicId) {
  try { await cloudinary.api.resource(publicId); return true; } catch (e) {
    if (e.error && e.error.http_code === 404) return false;
    throw new Error(`Cloudinary lookup failed: ${JSON.stringify(e.error || e.message)}`);
  }
}

async function firebasePhoneToken(phoneNumber) {
  const user = await firebaseAuth().createUser({ phoneNumber });
  fbUids.push(user.uid);
  const custom = await firebaseAuth().createCustomToken(user.uid);
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  const j = await r.json();
  if (!j.idToken) throw new Error(`Firebase token exchange failed: ${JSON.stringify(j.error || j)}`);
  return j.idToken;
}

async function makeUser(tag, role, extra = {}) {
  const u = await User.create({
    firstName: 'Test', lastName: tag, email: `lazybus.profile.${tag}.${RUN}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active', ...extra,
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function seedOtp(email, otp, purpose) {
  await Otp.updateMany({ email, consumedAt: null }, { $set: { consumedAt: new Date() } });
  return Otp.create({ email, purpose, otpHash: hashOtp(email, otp), expiresAt: new Date(Date.now() + 300_000) });
}

const randPhone = () => `+1555${Math.floor(1000000 + Math.random() * 8999999)}`;

async function main() {
  await connectDB(mongoose);
  await Promise.all([User.syncIndexes(), Otp.syncIndexes(), Session.syncIndexes()]);
  configureCloudinary(cloudinary);
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  API_KEY = firebaseWebApiKey();
  console.log(`Running admin profile E2E (run id ${RUN}) against ${BASE}\n`);

  const admin = await makeUser('admin', 'admin');
  const customer = await makeUser('cust', 'customer');
  const other = await makeUser('other', 'customer', { phone: randPhone(), isPhoneVerified: true });

  // ---------- Access control ----------
  await test('GET /admin/profile as admin', async () => {
    const r = await call('GET', '/admin/profile', { token: admin.token });
    expectStatus(r, 200);
    expect(r.body.data.user.email === admin.user.email, 'wrong user');
    expect(!('profileImagePublicId' in r.body.data.user), 'internal field leaked');
    return 'returns own profile, no internal fields';
  });
  await test('Customer cannot use admin profile API', async () => {
    const r = await call('GET', '/admin/profile', { token: customer.token });
    expectStatus(r, 403); return r.body.message;
  });
  await test('No token rejected', async () => {
    const r = await call('GET', '/admin/profile');
    expectStatus(r, 401); return r.body.message;
  });

  // ---------- Name ----------
  await test('PATCH name (role/email/status injection ignored)', async () => {
    const r = await call('PATCH', '/admin/profile', {
      token: admin.token,
      body: { firstName: '  Prince ', lastName: "D'Souza-Raj", role: 'customer', email: 'hack@example.com', status: 'blocked' },
    });
    expectStatus(r, 200);
    const u = r.body.data.user;
    expect(u.firstName === 'Prince' && u.lastName === "D'Souza-Raj", `name not saved: ${u.firstName} ${u.lastName}`);
    expect(u.role === 'admin' && u.status === 'active' && u.email === admin.user.email, 'injected fields were applied');
    return `${u.firstName} ${u.lastName}, role/email/status unchanged`;
  });
  await test('PATCH name validation', async () => {
    const empty = await call('PATCH', '/admin/profile', { token: admin.token, body: { firstName: '   ' } });
    expectStatus(empty, 400);
    const bad = await call('PATCH', '/admin/profile', { token: admin.token, body: { firstName: '<script>' } });
    expectStatus(bad, 400);
    const long = await call('PATCH', '/admin/profile', { token: admin.token, body: { firstName: 'a'.repeat(61) } });
    expectStatus(long, 400);
    return 'empty / script tags / >60 chars rejected';
  });

  // ---------- Photo ----------
  let firstPublicId;
  await test('Upload profile photo to Cloudinary', async () => {
    const r = await call('POST', '/admin/profile/photo', { token: admin.token, form: photoForm(makePng(64, [20, 88, 232]), 'image/png', 'a.png') });
    expectStatus(r, 200);
    const url = r.body.data.user.profileImage;
    expect(/^https:\/\/res\.cloudinary\.com\/.+\/lazybus\/profiles\//.test(url), `unexpected url ${url}`);
    const db = await User.findById(admin.user._id).select('+profileImagePublicId');
    firstPublicId = db.profileImagePublicId;
    publicIds.add(firstPublicId);
    expect(await cloudinaryExists(firstPublicId), 'image not in Cloudinary');
    return url;
  });
  await test('Replacing photo deletes the old Cloudinary image', async () => {
    const r = await call('POST', '/admin/profile/photo', { token: admin.token, form: photoForm(makePng(64, [22, 163, 74]), 'image/png', 'b.png') });
    expectStatus(r, 200);
    const db = await User.findById(admin.user._id).select('+profileImagePublicId');
    publicIds.add(db.profileImagePublicId);
    expect(db.profileImagePublicId !== firstPublicId, 'public id not changed');
    expect(!(await cloudinaryExists(firstPublicId)), 'old image still in Cloudinary');
    return 'old image destroyed';
  });
  await test('Non-image type rejected', async () => {
    const r = await call('POST', '/admin/profile/photo', { token: admin.token, form: photoForm(Buffer.from('hello'), 'text/plain', 'a.txt') });
    expectStatus(r, 400); return r.body.message;
  });
  await test('Fake image (spoofed MIME) rejected', async () => {
    const r = await call('POST', '/admin/profile/photo', { token: admin.token, form: photoForm(Buffer.from('<?php echo 1; ?>'), 'image/png', 'x.png') });
    expectStatus(r, 400); return r.body.message;
  });
  await test('Photo over 2 MB rejected', async () => {
    const r = await call('POST', '/admin/profile/photo', { token: admin.token, form: photoForm(Buffer.alloc(2 * 1024 * 1024 + 10, 1), 'image/png', 'big.png') });
    expectStatus(r, 400); return r.body.message;
  });
  await test('Upload without file rejected', async () => {
    const r = await call('POST', '/admin/profile/photo', { token: admin.token, form: new FormData() });
    expectStatus(r, 400); return r.body.message;
  });
  await test('DELETE photo clears it and removes it from Cloudinary', async () => {
    const before = await User.findById(admin.user._id).select('+profileImagePublicId');
    const r = await call('DELETE', '/admin/profile/photo', { token: admin.token });
    expectStatus(r, 200);
    expect(r.body.data.user.profileImage === null, 'photo still set');
    expect(!(await cloudinaryExists(before.profileImagePublicId)), 'image still in Cloudinary');
    return 'profileImage=null, Cloudinary image destroyed';
  });

  // ---------- Email change ----------
  const newEmail = `lazybus.profile.new.${RUN}@example.com`;
  await test('Email change to an email owned by another account -> 409', async () => {
    const r = await call('POST', '/admin/profile/email/send-otp', { token: admin.token, body: { email: other.user.email } });
    expectStatus(r, 409); return r.body.message;
  });
  await test('Email change to current email -> 400', async () => {
    const r = await call('POST', '/admin/profile/email/send-otp', { token: admin.token, body: { email: admin.user.email.toUpperCase() } });
    expectStatus(r, 400); return r.body.message;
  });
  await test('Login OTP cannot confirm an email change', async () => {
    await seedOtp(newEmail, '246810', 'login');
    const r = await call('POST', '/admin/profile/email/verify', { token: admin.token, body: { email: newEmail, otp: '246810' } });
    expectStatus(r, 400); return r.body.message;
  });
  await test('Email-change OTP cannot be used to log in', async () => {
    const stray = `lazybus.profile.stray.${RUN}@example.com`;
    await seedOtp(stray, '135790', 'email_change');
    const r = await call('POST', '/auth/email-otp/verify', { body: { email: stray, otp: '135790' } });
    expectStatus(r, 400);
    expect(!(await User.exists({ email: stray })), 'account was created');
    return r.body.message;
  });
  await test('Wrong email-change OTP rejected', async () => {
    await seedOtp(newEmail, '112233', 'email_change');
    const r = await call('POST', '/admin/profile/email/verify', { token: admin.token, body: { email: newEmail, otp: '999999' } });
    expectStatus(r, 400); return r.body.message;
  });
  await test('Correct email-change OTP updates email', async () => {
    const r = await call('POST', '/admin/profile/email/verify', { token: admin.token, body: { email: newEmail.toUpperCase(), otp: '112233' } });
    expectStatus(r, 200);
    const u = r.body.data.user;
    expect(u.email === newEmail && u.isEmailVerified, 'email not updated');
    return u.email;
  });

  // ---------- Phone change ----------
  const newPhone = randPhone();
  let phoneToken;
  await test('Phone change with Firebase-verified token', async () => {
    phoneToken = await firebasePhoneToken(newPhone);
    const r = await call('POST', '/admin/profile/phone', { token: admin.token, body: { idToken: phoneToken } });
    expectStatus(r, 200);
    const u = r.body.data.user;
    expect(u.phone === newPhone && u.isPhoneVerified && u.authProviders.includes('phone'), 'phone not updated');
    return u.phone;
  });
  await test('Same phone again -> 400', async () => {
    const r = await call('POST', '/admin/profile/phone', { token: admin.token, body: { idToken: phoneToken } });
    expectStatus(r, 400); return r.body.message;
  });
  await test("Another account's phone -> 409", async () => {
    const t = await firebasePhoneToken(other.user.phone);
    const r = await call('POST', '/admin/profile/phone', { token: admin.token, body: { idToken: t } });
    expectStatus(r, 409); return r.body.message;
  });
  await test('Forged phone token -> 401', async () => {
    const r = await call('POST', '/admin/profile/phone', { token: admin.token, body: { idToken: 'eyJhbGciOiJSUzI1NiJ9.forged.token-signature-value' } });
    expectStatus(r, 401); return r.body.message;
  });

  server.close();
}

async function cleanup() {
  for (const id of publicIds) { try { await cloudinary.uploader.destroy(id); } catch (_) { /* ignore */ } }
  for (const uid of fbUids) { try { await firebaseAuth().deleteUser(uid); } catch (_) { /* ignore */ } }
  await Session.deleteMany({ user: { $in: userIds } });
  await User.deleteMany({ _id: { $in: userIds } });
  await Otp.deleteMany({ email: new RegExp(`^lazybus\\.profile\\..*\\.${RUN}@example\\.com$`) });
}

main()
  .catch((e) => { console.error('Fatal:', e); results.push({ name: 'fatal', ok: false, detail: e.message }); })
  .finally(async () => {
    try { await cleanup(); } catch (e) { console.error('Cleanup error:', e.message); }
    const failed = results.filter((r) => !r.ok).length;
    console.log(`\n${results.length - failed}/${results.length} passed`);
    await mongoose.connection.close();
    // Firebase Admin / HTTP keep-alive handles would otherwise keep the process open.
    process.exit(failed ? 1 : 0);
  });
