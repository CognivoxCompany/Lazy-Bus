import 'package:flutter/material.dart';

import '../../../../core/network/booking_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../l10n/l10n.dart';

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
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(context.l10n.cannotCancelOnline)));
    return false;
  }
  final reasonCtrl = TextEditingController();
  // Everyone by default; untick passengers who still travel.
  final all = full.passengerList.map((p) => p.seatNo).toList();
  final pick = {...all};
  final ok = await showDialog<bool>(
    context: context,
    builder: (ctx) => StatefulBuilder(builder: (ctx, setState) => AlertDialog(
      title: Text(context.l10n.requestCancelQ),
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
              context.l10n.pnrSeatsLine(full.pnr, full.seats),
              style: TextStyle(fontSize: 12.5, color: AppColors.textGrey),
            ),
            if (all.length > 1) ...[
              const SizedBox(height: 10),
              Text(context.l10n.cancelWhoQ,
                  style: const TextStyle(fontWeight: FontWeight.w700)),
              for (final p in full.passengerList)
                CheckboxListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  value: pick.contains(p.seatNo),
                  title: Text('${p.seatNo} • ${p.name}'),
                  onChanged: (v) => setState(() {
                    if (v == true) {
                      pick.add(p.seatNo);
                    } else if (pick.length > 1) {
                      pick.remove(p.seatNo);
                    }
                  }),
                ),
            ],
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.greenLight,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      context.l10n.refundIfApproved,
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                  Text(
                    // Share of the policy refund for the ticked passengers (server works out the exact figure).
                    money(full.refundAmount * pick.length / (all.isEmpty ? 1 : all.length)),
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
            Text(
              context.l10n.cancelRequestNote,
              style: TextStyle(fontSize: 12),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: reasonCtrl,
              maxLength: 300,
              decoration: InputDecoration(
                hintText: context.l10n.reasonOptional,
                counterText: '',
              ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx, false),
          child: Text(context.l10n.keepBooking),
        ),
        TextButton(
          onPressed: () => Navigator.pop(ctx, true),
          style: TextButton.styleFrom(foregroundColor: AppColors.red),
          child: Text(context.l10n.sendRequest),
        ),
      ],
    )),
  );
  final reason = reasonCtrl.text;
  reasonCtrl.dispose();
  if (ok != true || !context.mounted) return false;
  final r = await _withSpinner(
    context,
    BookingApi.instance.cancel(
      b.id,
      reason: reason,
      seats: pick.length < all.length ? pick.toList() : const [],
    ),
  );
  if (r == null || !context.mounted) return false;
  ScaffoldMessenger.of(context).showSnackBar(SnackBar(
    content: Text(r.done
        ? context.l10n.cancelledRefundOnWay(money(r.refund))
        : context.l10n.cancelRequestSent),
  ));
  return true;
}

/// Takes back an open cancel request after a confirm. True when done.
Future<bool> withdrawCancelFlow(BuildContext context, Booking b) async {
  final ok = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      content: Text(ctx.l10n.withdrawRequestQ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx, false),
          child: Text(ctx.l10n.cancel),
        ),
        TextButton(
          onPressed: () => Navigator.pop(ctx, true),
          child: Text(ctx.l10n.withdrawRequest),
        ),
      ],
    ),
  );
  if (ok != true || !context.mounted) return false;
  final done = await _withSpinner(
    context,
    BookingApi.instance.withdrawCancel(b.id).then((_) => true),
  );
  if (done != true || !context.mounted) return false;
  ScaffoldMessenger.of(context)
      .showSnackBar(SnackBar(content: Text(context.l10n.requestWithdrawn)));
  return true;
}
