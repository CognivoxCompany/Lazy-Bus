const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');

/**
 * Admins sign in through the shared /api/auth endpoints; this controller only exposes
 * admin-gated auth checks. There is intentionally NO public admin-registration handler
 * (admins are created via `npm run seed:admin`).
 */
exports.dashboardAccess = asyncHandler(async (req, res) => {
  sendSuccess(res, {
    message: 'Admin dashboard access granted',
    data: { access: true, role: req.user.role, user: req.user.toPublicJSON() },
  });
});
