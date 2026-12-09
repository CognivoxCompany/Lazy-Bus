import 'package:flutter/material.dart';

import '../../../../core/network/booking_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';

/// Shows a spinner while [task] runs; returns its result or null on error
/// (the error is shown in a SnackBar).
Future<T?> _withSpinner<T>(BuildContext context, Future<T> task) async {
  showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (_) => const Center(child: CircularProgressIndicator()),
  );
  try {
    final r = await task;
    if (context.mounted) Navigator.pop(context);
    return r;
  } catch (e) {
    if (context.mounted) {
      Navigator.pop(context);
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text('$e')));
    }
    return null;
  }
}

/// The booking with passengers, stops and QR. A list card has none of
/// these, so it is loaded (with a spinner); null on error.
Future<Booking?> fullBooking(BuildContext context, Booking b) async {
  if (b.id.isEmpty || b.passengerList.isNotEmpty) return b;
  return _withSpinner(context, BookingApi.instance.booking(b.id));
}

/// Opens the E-Ticket. A list card has no passengers or QR, so the full
/// booking is loaded first.
Future<void> openTicket(BuildContext context, Booking b) async {
  var full = b;
  if (b.id.isNotEmpty && b.passengerList.isEmpty) {
    final loaded = await _withSpinner(
      context,
      BookingApi.instance.booking(b.id),
    );
    if (loaded == null) return;
    full = loaded;
  }
  if (context.mounted) {
    Navigator.pushNamed(context, '/ticket', arguments: full);
  }
}

/// Asks to confirm with the refund amount, then cancels. Returns true when
/// the booking was cancelled.
Future<bool> cancelBookingFlow(BuildContext context, Booking b) async {
  final full = await _withSpinner(context, BookingApi.instance.booking(b.id));
  if (full == null || !context.mounted) return false;
  if (!full.canCancel) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'This booking can no longer be cancelled online. Please contact support.',
        ),
      ),
    );
    return false;
  }
  final reasonCtrl = TextEditingController();
  final ok = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: const Text('Cancel Booking?'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${full.fromCity} → ${full.toCity} • ${full.depDate}',
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            Text(
              'PNR ${full.pnr} • Seats ${full.seats}',
              style: const TextStyle(fontSize: 12.5, color: AppColors.textGrey),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.greenLight,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Row(
                children: [
                  const Expanded(
                    child: Text(
                      'Refund amount',
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                  Text(
                    money(full.refundAmount),
                    style: const TextStyle(
                      fontWeight: FontWeight.w900,
                      color: AppColors.green,
                      fontSize: 16,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Convenience fee is not refunded. The refund goes to your original payment method in 5–7 working days.',
              style: TextStyle(fontSize: 12),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: reasonCtrl,
              maxLength: 300,
              decoration: const InputDecoration(
                hintText: 'Reason (optional)',
                counterText: '',
              ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx, false),
          child: const Text('Keep Booking'),
        ),
        TextButton(
          onPressed: () => Navigator.pop(ctx, true),
          style: TextButton.styleFrom(foregroundColor: AppColors.red),
          child: const Text('Cancel Booking'),
        ),
      ],
    ),
  );
  final reason = reasonCtrl.text;
  reasonCtrl.dispose();
  if (ok != true || !context.mounted) return false;
  final refund = await _withSpinner(
    context,
    BookingApi.instance.cancel(b.id, reason: reason),
  );
  if (refund == null || !context.mounted) return false;
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(
        refund > 0
            ? 'Booking cancelled. ${money(refund)} will be refunded in 5–7 working days.'
            : 'Booking cancelled.',
      ),
    ),
  );
  return true;
}
