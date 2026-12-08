const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const settingsService = require('../../services/settings.service');

exports.getSettings = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Settings fetched', data: { settings: await settingsService.getAdminSettings() } });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.updateSettings(req.body, req.user._id);
  sendSuccess(res, { message: 'Settings saved', data: { settings } });
});

/** Public, non-sensitive subset for the customer website / app. */
exports.getPublicSettings = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Settings fetched', data: { settings: await settingsService.getPublicSettings() } });
});
