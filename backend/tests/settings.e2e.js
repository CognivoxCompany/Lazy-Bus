/**
 * Admin settings E2E against the REAL MongoDB.
 * The platform settings document is snapshotted first and restored exactly at the end,
 * so running this never changes live settings. Test users/sessions are deleted.
 *
 * Run:  npm run test:settings
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Setting = require('../src/models/Setting');
const { issueSession } = require('../src/services/auth.service');

const RUN = Date.now().toString(36);
const results = [];
const userIds = [];
let BASE;

async function call(method, url, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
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

async function makeUser(tag, role) {
  const u = await User.create({
    firstName: 'Settings', lastName: tag, email: `lazybus.settings.${tag}.${RUN}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active',
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

let snapshot = null;

async function main() {
  await connectDB(mongoose);
  await Promise.all([User.syncIndexes(), Session.syncIndexes(), Setting.syncIndexes()]);
  snapshot = await Setting.findOne({ key: 'platform' }).lean();
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running settings E2E (run id ${RUN}) against ${BASE}; existing settings doc: ${snapshot ? 'yes (will be restored)' : 'no'}\n`);

  const admin = await makeUser('admin', 'admin');
  const customer = await makeUser('cust', 'customer');

  await test('GET /admin/settings returns settings + safe Cloudinary status', async () => {
    const r = await call('GET', '/admin/settings', { token: admin.token });
    expectStatus(r, 200);
    const s = r.body.data.settings;
    expect(typeof s.platformName === 'string' && typeof s.commissionRate === 'number', 'missing fields');
    const raw = JSON.stringify(r.body);
    const secret = process.env.CLOUDINARY_API_SECRET;
    expect(!secret || !raw.includes(secret), 'Cloudinary secret leaked');
    expect(!raw.includes(process.env.CLOUDINARY_API_KEY), 'full Cloudinary API key leaked');
    expect(s.cloudinaryConnected === true, 'cloudinary not reported connected');
    return `platform=${s.platformName}, cloudinary=${s.cloudinaryCloudName}, key=${s.cloudinaryApiKeyMasked}`;
  });

  await test('Only one settings document exists', async () => {
    await Promise.all([1, 2, 3].map(() => call('GET', '/admin/settings', { token: admin.token })));
    const n = await Setting.countDocuments({ key: 'platform' });
    expect(n === 1, `found ${n} documents`); return '1 document after concurrent reads';
  });

  await test('Customer blocked (403) / no token (401)', async () => {
    const a = await call('GET', '/admin/settings', { token: customer.token });
    expectStatus(a, 403);
    const b = await call('PATCH', '/admin/settings', { token: customer.token, body: { maintenanceMode: true } });
    expectStatus(b, 403);
    const c = await call('GET', '/admin/settings');
    expectStatus(c, 401);
    return 'GET/PATCH denied';
  });

  await test('PATCH saves values, trims text, records who saved', async () => {
    const r = await call('PATCH', '/admin/settings', {
      token: admin.token,
      body: { platformName: '  LazyBus Test ', commissionRate: 9.25, maxSeatsPerBooking: 4, codEnabled: true, supportEmail: 'Help@LazyBus.in' },
    });
    expectStatus(r, 200);
    const s = r.body.data.settings;
    expect(s.platformName === 'LazyBus Test' && s.commissionRate === 9.25 && s.maxSeatsPerBooking === 4 && s.codEnabled === true, 'values not saved');
    expect(s.supportEmail === 'help@lazybus.in', 'email not lowercased');
    expect(s.updatedBy && s.updatedBy.id === admin.user._id.toString(), 'updatedBy missing');
    const again = await call('GET', '/admin/settings', { token: admin.token });
    expect(again.body.data.settings.commissionRate === 9.25, 'not persisted');
    return `saved & persisted, updatedBy=${s.updatedBy.name}`;
  });

  await test('Unknown / secret fields are ignored', async () => {
    const r = await call('PATCH', '/admin/settings', {
      token: admin.token,
      body: { tagline: 'Safe change', cloudinaryApiSecret: 'x', cloudinaryCloudName: 'evil', currency: 'USD', key: 'other', updatedBy: customer.user._id },
    });
    expectStatus(r, 200);
    const s = r.body.data.settings;
    expect(s.currency === 'INR' && s.cloudinaryCloudName === process.env.CLOUDINARY_CLOUD_NAME, 'protected field changed');
    expect(s.updatedBy.id === admin.user._id.toString(), 'updatedBy spoofed');
    const doc = await Setting.findOne({ key: 'platform' }).lean();
    expect(!('cloudinaryApiSecret' in doc) && !('cloudinaryCloudName' in doc), 'unknown field stored');
    return 'currency/cloud name/updatedBy untouched, nothing extra stored';
  });

  await test('Validation errors (range, type, format, HTML)', async () => {
    const cases = [
      { commissionRate: 75 }, { gstRate: -1 }, { maxSeatsPerBooking: 2.5 }, { convenienceFee: '30' },
      { maintenanceMode: 'yes' }, { supportEmail: 'not-email' }, { supportPhone: 'call me' },
      { platformName: '   ' }, { companyName: '<script>alert(1)</script>' }, { cloudinaryUploadPreset: 'bad preset!' },
    ];
    for (const body of cases) {
      const r = await call('PATCH', '/admin/settings', { token: admin.token, body });
      expect(r.status === 400, `${JSON.stringify(body)} -> ${r.status}`);
    }
    return `${cases.length} invalid payloads rejected with 400`;
  });

  await test('Empty update rejected', async () => {
    const r = await call('PATCH', '/admin/settings', { token: admin.token, body: {} });
    expectStatus(r, 400); return r.body.message;
  });

  await test('Cannot disable every payment method', async () => {
    const r = await call('PATCH', '/admin/settings', {
      token: admin.token, body: { razorpayEnabled: false, upiEnabled: false, walletEnabled: false, codEnabled: false },
    });
    expectStatus(r, 400); return r.body.message;
  });

  await test('GET /settings/public (no login) exposes only safe fields', async () => {
    const r = await call('GET', '/settings/public');
    expectStatus(r, 200);
    const s = r.body.data.settings;
    expect(s.platformName === 'LazyBus Test', 'stale public value');
    ['commissionRate', 'autoApproveRefunds', 'cloudinaryUploadPreset', 'updatedBy', 'cloudinaryCloudName', '_id'].forEach((k) => {
      expect(!(k in s), `${k} exposed publicly`);
    });
    return Object.keys(s).join(', ');
  });

  server.close();
}

async function cleanup() {
  if (snapshot) {
    await Setting.replaceOne({ _id: snapshot._id }, snapshot);
  } else {
    await Setting.deleteOne({ key: 'platform' });
  }
  await Session.deleteMany({ user: { $in: userIds } });
  await User.deleteMany({ _id: { $in: userIds } });
}

main()
  .catch((e) => { console.error('Fatal:', e); results.push({ name: 'fatal', ok: false, detail: e.message }); })
  .finally(async () => {
    try { await cleanup(); console.log('\nSettings restored, test users removed.'); } catch (e) { console.error('Cleanup error:', e.message); }
    const failed = results.filter((r) => !r.ok).length;
    console.log(`${results.length - failed}/${results.length} passed`);
    await mongoose.connection.close();
    process.exit(failed ? 1 : 0);
  });
