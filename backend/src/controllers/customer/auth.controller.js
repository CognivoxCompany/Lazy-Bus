const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');

/** Customers sign in through the shared /api/auth endpoints; this exposes customer-gated checks. */
exports.dashboardAccess = asyncHandler(async (req, res) => {
  sendSuccess(res, {
    message: 'Customer dashboard access granted',
    data: { access: true, role: req.user.role, user: req.user.toPublicJSON() },
  });
});
