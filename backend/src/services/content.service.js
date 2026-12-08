const mongoose = require('mongoose');
const Banner = require('../models/Banner');
const Faq = require('../models/Faq');
const ContentPage = require('../models/ContentPage');
const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');
const { makeCrud } = require('./crud.service');
const { enumFilter } = require('../utils/query');
const { todayIST } = require('../utils/time');
const { uploadImage, destroyImage } = require('./media.service');

const PAGES = ContentPage.PAGES;

function bannerState(b, today = todayIST()) {
  if (b.status !== 'active') return 'inactive';
  if (b.endDate && b.endDate < today) return 'expired';
  if (b.startDate && b.startDate > today) return 'scheduled';
  return 'live';
}
const liveFilter = (today) => ({
  status: 'active',
  $and: [
    { $or: [{ startDate: { $exists: false } }, { startDate: null }, { startDate: { $lte: today } }] },
    { $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: today } }] },
  ],
});

/* ------------------------------ Banners ------------------------------ */

const banners = makeCrud({
  Model: Banner,
  label: 'Banner',
  searchFields: ['title', 'subtitle', 'couponCode'],
  sort: { placement: 1, order: 1, createdAt: -1 },
  filters: (q) => {
    const f = {};
    const placement = enumFilter(q.placement, ['home_hero', 'offers', 'search_results'], 'Placement');
    const status = enumFilter(q.status, ['active', 'inactive'], 'Status');
    if (placement) f.placement = placement;
    if (status) f.status = status;
    return f;
  },
  decorate: async (items) => {
    const today = todayIST();
    return items.map((b) => ({ ...b, state: bannerState(b, today) }));
  },
  async summary() {
    const today = todayIST();
    const all = await Banner.find().select('status startDate endDate').lean();
    const s = all.map((b) => bannerState(b, today));
    return { total: all.length, live: s.filter((x) => x === 'live').length, scheduled: s.filter((x) => x === 'scheduled').length };
  },
  async beforeWrite(b) {
    if (b.startDate && b.endDate && b.startDate > b.endDate) throw ApiError.badRequest('"Start date" must be on or before "End date".');
    if (b.ctaLink && !/^(\/[^\s]*|https:\/\/[^\s]+)$/.test(b.ctaLink)) throw ApiError.badRequest('Button link must start with "/" (a page on the site) or "https://".');
    if (b.ctaLink && !b.ctaLabel) throw ApiError.badRequest('Add button text for the link.');
    if (b.isModified('couponCode') && b.couponCode && !(await Coupon.exists({ code: b.couponCode }))) {
      throw ApiError.badRequest(`Coupon ${b.couponCode} does not exist.`);
    }
  },
  async beforeDelete(b) {
    const full = await Banner.findById(b._id).select('+imagePublicId').lean();
    b.$locals.imagePublicId = full?.imagePublicId; // removed from Cloudinary once the banner is gone
  },
  async afterDelete(b) {
    await destroyImage(b.$locals.imagePublicId);
  },
});

async function setBannerImage(id, file) {
  if (!file) throw ApiError.badRequest('Image file is required (field name: "image").');
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Banner not found.');
  const banner = await Banner.findById(id).select('+imagePublicId');
  if (!banner) throw ApiError.notFound('Banner not found.');
  const result = await uploadImage(file.buffer, {
    folder: 'lazybus/banners',
    transformation: [{ width: 1600, height: 600, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
  });
  const old = banner.imagePublicId;
  banner.imageUrl = result.secure_url;
  banner.imagePublicId = result.public_id;
  await banner.save();
  await destroyImage(old);
  return banners.get(id);
}

async function removeBannerImage(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Banner not found.');
  const banner = await Banner.findById(id).select('+imagePublicId');
  if (!banner) throw ApiError.notFound('Banner not found.');
  const old = banner.imagePublicId;
  banner.imageUrl = '';
  banner.imagePublicId = '';
  await banner.save();
  await destroyImage(old);
  return banners.get(id);
}

/* -------------------------------- FAQs ------------------------------- */

const faqs = makeCrud({
  Model: Faq,
  label: 'FAQ',
  searchFields: ['question', 'answer'],
  sort: { category: 1, order: 1, createdAt: 1 },
  filters: (q) => {
    const f = {};
    const category = enumFilter(q.category, Faq.CATEGORIES, 'Category');
    const status = enumFilter(q.status, ['active', 'inactive'], 'Status');
    if (category) f.category = category;
    if (status) f.status = status;
    return f;
  },
  async summary() {
    const rows = await Faq.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]);
    const by = Object.fromEntries(rows.map((r) => [r._id, r.n]));
    return { total: (by.active || 0) + (by.inactive || 0), active: by.active || 0 };
  },
});

/* -------------------------------- Pages ------------------------------ */

/** All fixed pages, including ones never written yet (shown as empty drafts). */
async function listPages() {
  const docs = await ContentPage.find().populate('updatedBy', 'firstName lastName').lean();
  const bySlug = new Map(docs.map((d) => [d.slug, d]));
  return Object.entries(PAGES).map(([slug, title]) => {
    const d = bySlug.get(slug);
    return d
      ? { ...d, words: d.body ? d.body.split(/\s+/).filter(Boolean).length : 0 }
      : { slug, title, body: '', status: 'draft', version: 0, words: 0, updatedAt: null };
  });
}

async function savePage(slug, input, adminId) {
  if (!PAGES[slug]) throw ApiError.notFound('Page not found.');
  const page = (await ContentPage.findOne({ slug })) || new ContentPage({ slug, title: PAGES[slug] });
  if (input.updatedAt && page.updatedAt && new Date(input.updatedAt).getTime() !== page.updatedAt.getTime()) {
    throw ApiError.conflict('Someone else saved this page meanwhile. Reload it and make your change again.');
  }
  if (input.title !== undefined) page.title = input.title.trim();
  if (input.body !== undefined) page.body = input.body.replace(/\r\n/g, '\n').trim();
  if (input.status !== undefined) page.status = input.status;
  if (page.status === 'published' && !page.body) throw ApiError.badRequest('Write some text before publishing.');
  if (page.status === 'published' && (page.isNew || page.isModified('body') || page.isModified('title') || page.isModified('status'))) page.version += 1;
  page.updatedBy = adminId;
  await page.save();
  return (await listPages()).find((p) => p.slug === slug);
}

/* --------------------------- Public (no login) ----------------------- */

/** What the customer website / app shows: live banners, active FAQs, published page list. */
async function publicContent() {
  const today = todayIST();
  const [bannerDocs, faqDocs, pages] = await Promise.all([
    Banner.find(liveFilter(today)).sort({ placement: 1, order: 1, createdAt: -1 })
      .select('title subtitle placement ctaLabel ctaLink couponCode imageUrl order').lean(),
    Faq.find({ status: 'active' }).sort({ category: 1, order: 1, createdAt: 1 }).select('question answer category order').lean(),
    ContentPage.find({ status: 'published' }).select('slug title updatedAt version').lean(),
  ]);
  return { banners: bannerDocs, faqs: faqDocs, pages };
}

async function publicPage(slug) {
  const page = PAGES[slug] ? await ContentPage.findOne({ slug, status: 'published' }).select('slug title body updatedAt version').lean() : null;
  if (!page) throw ApiError.notFound('Page not found.');
  return page;
}

module.exports = { banners, setBannerImage, removeBannerImage, faqs, listPages, savePage, publicContent, publicPage, PAGES };
