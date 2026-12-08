const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const { publicOffers, checkCoupon } = require('../../services/coupon.service');
const checkout = require('../../services/checkout.service');

exports.listOffers = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Offers fetched', data: { items: await publicOffers() } });
});

exports.validateCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body.couponCode || req.body.code || '').trim();
  if (!code) throw ApiError.badRequest('Enter a coupon code.');

  if (req.body.scheduleId && req.body.travelDate && Array.isArray(req.body.seats) && req.body.seats.length) {
    const data = await checkout.quote(req.user, {
      scheduleId: req.body.scheduleId,
      travelDate: req.body.travelDate,
      seats: req.body.seats,
      couponCode: code,
      paymentMethod: req.body.paymentMethod,
      phone: req.body.phone,
    });
    return sendSuccess(res, { message: 'Coupon applied', data });
  }

  const seatTotal = Number(req.body.seatTotal || 0);
  if (!Number.isFinite(seatTotal) || seatTotal <= 0) {
    throw ApiError.badRequest('Select seats or provide a booking amount to check this coupon.');
  }
  const result = await checkCoupon(code, {
    routeId: req.body.routeId,
    seatTotal,
    paymentMethod: req.body.paymentMethod,
    phone: req.body.phone || req.user.phone || req.user.contactPhone,
  });
  return sendSuccess(res, {
    message: 'Coupon is valid',
    data: {
      coupon: { code: result.coupon.code, title: result.coupon.name, discount: result.discount },
      discount: result.discount,
    },
  });
});
