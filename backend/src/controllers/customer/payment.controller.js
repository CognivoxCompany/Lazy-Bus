const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const Booking = require('../../models/Booking');
const Payment = require('../../models/Payment');
const { pagination, pageResult, enumFilter } = require('../../utils/query');

exports.listPayments = asyncHandler(async (req, res) => {
  const page = pagination(req.query);
  const kind = enumFilter(req.query.kind, ['payment', 'refund'], 'kind');
  const bookings = await Booking.find({ user: req.user._id })
    .select('_id bookingNo pnr trip travelDate')
    .lean();
  const bookingIds = bookings.map((b) => b._id);
  const bookingMap = new Map(bookings.map((b) => [String(b._id), b]));

  if (!bookingIds.length) {
    return sendSuccess(res, {
      message: 'Payments fetched',
      data: { ...pageResult([], 0, page), summary: { totalPaid: 0, totalRefunded: 0 } },
    });
  }

  const filter = { booking: { $in: bookingIds }, ...(kind && { kind }) };
  const [rows, total, totals] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit).lean(),
    Payment.countDocuments(filter),
    Payment.aggregate([
      { $match: { booking: { $in: bookingIds }, status: 'success' } },
      { $group: { _id: '$kind', total: { $sum: '$amount' } } },
    ]),
  ]);

  const byKind = Object.fromEntries(totals.map((t) => [t._id, Math.round((t.total || 0) * 100) / 100]));
  const items = rows.map((p) => {
    const b = bookingMap.get(String(p.booking));
    return {
      _id: p._id,
      kind: p.kind,
      amount: p.amount,
      method: p.method,
      reference: p.reference,
      status: p.status,
      createdAt: p.createdAt,
      booking: b ? {
        _id: b._id,
        bookingNo: b.bookingNo,
        pnr: b.pnr,
        fromCity: b.trip?.fromCity || '',
        toCity: b.trip?.toCity || '',
        travelDate: b.travelDate,
      } : null,
    };
  });

  return sendSuccess(res, {
    message: 'Payments fetched',
    data: {
      ...pageResult(items, total, page),
      summary: { totalPaid: byKind.payment || 0, totalRefunded: byKind.refund || 0 },
    },
  });
});

exports.getPayment = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.notFound('Payment not found.');
  const p = await Payment.findById(req.params.id).lean();
  if (!p) throw ApiError.notFound('Payment not found.');
  const b = await Booking.findOne({ _id: p.booking, user: req.user._id })
    .select('_id bookingNo pnr trip travelDate')
    .lean();
  if (!b) throw ApiError.notFound('Payment not found.');
  return sendSuccess(res, {
    message: 'Payment fetched',
    data: {
      payment: {
        ...p,
        booking: {
          _id: b._id,
          bookingNo: b.bookingNo,
          pnr: b.pnr,
          fromCity: b.trip?.fromCity || '',
          toCity: b.trip?.toCity || '',
          travelDate: b.travelDate,
        },
      },
    },
  });
});
