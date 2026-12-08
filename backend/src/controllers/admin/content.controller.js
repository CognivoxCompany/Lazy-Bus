const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const content = require('../../services/content.service');

exports.uploadBannerImage = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Banner image updated', data: { item: await content.setBannerImage(req.params.id, req.file) } });
});
exports.removeBannerImage = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Banner image removed', data: { item: await content.removeBannerImage(req.params.id) } });
});
exports.listPages = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Pages fetched', data: { items: await content.listPages() } });
});
exports.savePage = asyncHandler(async (req, res) => {
  const item = await content.savePage(req.params.slug, req.body, req.user._id);
  sendSuccess(res, { message: item.status === 'published' ? `${item.title} published` : `${item.title} saved as draft`, data: { item } });
});
exports.publicContent = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'public, max-age=60');
  sendSuccess(res, { message: 'Content fetched', data: await content.publicContent() });
});
exports.publicPage = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'public, max-age=60');
  sendSuccess(res, { message: 'Page fetched', data: { page: await content.publicPage(req.params.slug) } });
});
