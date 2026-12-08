/**
 * Content management: banners, FAQs, legal pages, public content API — E2E against the REAL MongoDB.
 * Everything it creates is tagged with the run id and deleted at the end; pages are restored to how they were.
 *
 * Run:  npm run test:content
 */
process.env.NODE_ENV = process.env.NODE_ENV === 'production' ? 'production' : 'development';

const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Banner = require('../src/models/Banner');
const Faq = require('../src/models/Faq');
const ContentPage = require('../src/models/ContentPage');
const Coupon = require('../src/models/Coupon');
const { issueSession } = require('../src/services/auth.service');
const { todayIST, addDays } = require('../src/utils/time');

const RUN = Date.now().toString(36).toUpperCase();
const results = [];
const userIds = [];
let pagesBefore = [];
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
function expectStatus(r, code) { expect(r.status === code, `expected HTTP ${code}, got ${r.status}: ${JSON.stringify(r.body)}`); }

async function makeUser(tag, role) {
  const u = await User.create({
    firstName: 'Content', lastName: tag, email: `lazybus.content.${tag}.${RUN.toLowerCase()}@example.com`,
    isEmailVerified: true, authProviders: ['email'], role, status: 'active',
  });
  userIds.push(u._id);
  const { token } = await issueSession(u, 'email');
  return { user: u, token };
}

async function main() {
  await connectDB(mongoose);
  await Promise.all([Banner, Faq, ContentPage, User, Session].map((M) => M.syncIndexes()));
  pagesBefore = await ContentPage.find().lean();
  const server = app.listen(0);
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  console.log(`Running content E2E (run ${RUN}) against ${BASE}\n`);

  const T = (await makeUser('admin', 'admin')).token;
  const C = (await makeUser('cust', 'customer')).token;
  const post = (url, body) => call('POST', url, { token: T, body });
  const today = todayIST();
  const banners = {};

  await test('Customers cannot use admin content APIs', async () => {
    const r = await call('GET', '/admin/content/banners', { token: C });
    expect(r.status === 403, `got ${r.status}`);
    return '403';
  });

  await test('Banner validation', async () => {
    const bad = (b) => post('/admin/content/banners', { title: `Bad ${RUN}`, ...b });
    const rs = await Promise.all([
      bad({ ctaLabel: 'Go', ctaLink: 'javascript:alert(1)' }), bad({ ctaLink: '/offers' }),
      bad({ startDate: addDays(today, 5), endDate: today }), bad({ couponCode: `NOPE${RUN}` }), bad({ title: 'x' }),
    ]);
    rs.forEach((x, i) => expect(x.status === 400, `case ${i + 1} -> ${x.status}`));
    return rs.map((x) => x.body.message).join(' | ');
  });

  await test('Create banners: live, scheduled, expired, inactive', async () => {
    const mk = async (key, b) => {
      const r = await post('/admin/content/banners', { title: `${key} ${RUN}`, subtitle: 'Test', ...b });
      expectStatus(r, 201); banners[key] = r.body.data.item;
    };
    await mk('live', { ctaLabel: 'Book now', ctaLink: '/search', order: 1 });
    await mk('scheduled', { startDate: addDays(today, 3) });
    await mk('expired', { startDate: '2020-01-01', endDate: '2020-01-31' });
    await mk('off', { status: 'inactive' });
    const states = Object.fromEntries(Object.entries(banners).map(([k, v]) => [k, v.state]));
    expect(states.live === 'live' && states.scheduled === 'scheduled' && states.expired === 'expired' && states.off === 'inactive', JSON.stringify(states));
    expect(!('imagePublicId' in banners.live), 'image id hidden');
    return JSON.stringify(states);
  });

  await test('Banner can carry an existing coupon code', async () => {
    const c = await Coupon.create({ code: `BN${RUN.slice(-6)}`, name: 'Banner coupon', discountType: 'flat', discountValue: 50 });
    try {
      const r = await call('PATCH', `/admin/content/banners/${banners.live._id}`, { token: T, body: { couponCode: c.code.toLowerCase() } });
      expectStatus(r, 200);
      expect(r.body.data.item.couponCode === c.code, `code ${r.body.data.item.couponCode}`);
      return c.code;
    } finally { await Coupon.deleteOne({ _id: c._id }); }
  });

  await test('Remove image on a banner without one is fine', async () => {
    const r = await call('DELETE', `/admin/content/banners/${banners.live._id}/image`, { token: T });
    expectStatus(r, 200);
    return 'ok';
  });

  let faqA;
  await test('FAQs: create, validate, deactivate', async () => {
    const bad = await post('/admin/content/faqs', { question: 'Hi?', answer: 'x' });
    expect(bad.status === 400, `bad -> ${bad.status}`);
    const a = await post('/admin/content/faqs', { question: `How do I cancel ${RUN}?`, answer: 'Open My Bookings and press Cancel.', category: 'cancellation', order: 1 });
    const b = await post('/admin/content/faqs', { question: `Hidden question ${RUN}?`, answer: 'Not shown to customers.', status: 'inactive' });
    expectStatus(a, 201); expectStatus(b, 201); faqA = a.body.data.item;
    const list = await call('GET', `/admin/content/faqs?search=${RUN}`, { token: T });
    expect(list.body.data.items.length === 2 && list.body.data.summary.total >= 2, 'admin sees both');
    return `summary ${JSON.stringify(list.body.data.summary)}`;
  });

  let terms;
  await test('Pages: all 5 listed; empty page cannot be published', async () => {
    const r = await call('GET', '/admin/content/pages', { token: T });
    expectStatus(r, 200);
    expect(r.body.data.items.map((p) => p.slug).join() === 'terms,privacy,cancellation-policy,about,contact', 'slugs');
    terms = r.body.data.items.find((p) => p.slug === 'terms');
    const empty = await call('PUT', '/admin/content/pages/terms', { token: T, body: { body: '', status: 'published' } });
    expect(empty.status === 400, `empty publish -> ${empty.status}`);
    const nope = await call('PUT', '/admin/content/pages/nope', { token: T, body: { body: 'x' } });
    expect(nope.status === 404, `unknown slug -> ${nope.status}`);
    return r.body.data.items.map((p) => `${p.slug}:${p.status}`).join(', ');
  });

  await test('Pages: draft stays private, publish bumps version, long text accepted, stale save refused', async () => {
    const long = `Terms ${RUN}\n\n` + 'Tickets are subject to operator boarding rules. '.repeat(700); // ~35 KB
    const d = await call('PUT', '/admin/content/pages/terms', { token: T, body: { body: long, status: 'draft' } });
    expectStatus(d, 200);
    const priv = await call('GET', '/content/pages/terms');
    expect(priv.status === 404 || !priv.body.data.page.body.includes(RUN), 'draft not public');
    const p = await call('PUT', '/admin/content/pages/terms', { token: T, body: { status: 'published', updatedAt: d.body.data.item.updatedAt } });
    expectStatus(p, 200);
    expect(p.body.data.item.version === (terms.version || 0) + 1 + (terms.status === 'published' ? 0 : 0), `version ${p.body.data.item.version}`);
    const pub = await call('GET', '/content/pages/terms');
    expectStatus(pub, 200);
    expect(pub.body.data.page.body.includes(RUN) && pub.body.data.page.body.length > 30000, 'public text');
    const stale = await call('PUT', '/admin/content/pages/terms', { token: T, body: { body: 'Old edit', updatedAt: d.body.data.item.updatedAt } });
    expect(stale.status === 409, `stale -> ${stale.status}`);
    return `v${p.body.data.item.version}, ${Math.round(long.length / 1024)} KB`;
  });

  await test('Public content (no login): only live banners, active FAQs, published pages', async () => {
    const r = await call('GET', '/content/public');
    expectStatus(r, 200);
    const titles = r.body.data.banners.map((b) => b.title);
    expect(titles.includes(`live ${RUN}`), 'live banner shown');
    expect(!titles.some((t) => /^(scheduled|expired|off) /.test(t) && t.endsWith(RUN)), `hidden banners leaked: ${titles}`);
    expect(r.body.data.banners.every((b) => !('imagePublicId' in b) && !('createdBy' in b)), 'no internal fields');
    const qs = r.body.data.faqs.map((f) => f.question);
    expect(qs.includes(faqA.question) && !qs.some((q) => q.startsWith('Hidden question')), 'faqs filtered');
    expect(r.body.data.pages.some((p) => p.slug === 'terms') && !r.body.data.pages.some((p) => 'body' in p), 'pages list without body');
    return `${r.body.data.banners.length} banners, ${r.body.data.faqs.length} faqs, ${r.body.data.pages.length} pages`;
  });

  await test('Delete banner and FAQ', async () => {
    const a = await call('DELETE', `/admin/content/banners/${banners.off._id}`, { token: T });
    const b = await call('DELETE', `/admin/content/faqs/${faqA._id}`, { token: T });
    expectStatus(a, 200); expectStatus(b, 200);
    return 'deleted';
  });

  server.close();
}

async function cleanup() {
  await Banner.deleteMany({ title: new RegExp(RUN) });
  await Faq.deleteMany({ question: new RegExp(RUN) });
  // Put the legal pages back exactly as they were before the test.
  await ContentPage.deleteMany({ slug: { $nin: pagesBefore.map((p) => p.slug) } });
  for (const p of pagesBefore) await ContentPage.replaceOne({ _id: p._id }, p, { upsert: true });
  await Session.deleteMany({ user: { $in: userIds } });
  await User.deleteMany({ _id: { $in: userIds } });
}

main()
  .catch((e) => { console.error('Fatal:', e); results.push({ name: 'fatal', ok: false, detail: e.message }); })
  .finally(async () => {
    try { await cleanup(); console.log('\nTest data removed, pages restored.'); } catch (e) { console.error('Cleanup error:', e.message); }
    const failed = results.filter((r) => !r.ok).length;
    console.log(`${results.length - failed}/${results.length} passed`);
    await mongoose.connection.close();
    process.exit(failed ? 1 : 0);
  });
