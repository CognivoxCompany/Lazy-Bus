import 'package:flutter/material.dart';

import '../../../../core/network/api_client.dart';
import '../../../../core/network/content_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../l10n/l10n.dart';


/// "09 Dec 2026, 12:34 PM"
String supportDateTime(DateTime? d) {
  if (d == null) return '';
  final h = d.hour % 12 == 0 ? 12 : d.hour % 12;
  return '${d.day.toString().padLeft(2, '0')} ${monthShort(d.month)} ${d.year}, '
      '$h:${d.minute.toString().padLeft(2, '0')} ${d.hour < 12 ? 'AM' : 'PM'}';
}

String supportError(Object e) =>
    e is ApiException ? e.message : l10nNow.errReachLazyBus;

void supportToast(BuildContext context, String msg) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg)));
}

class RequestStatusChip extends StatelessWidget {
  final SupportRequest request;
  const RequestStatusChip(this.request, {super.key});

  @override
  Widget build(BuildContext context) {
    final (fg, bg) = switch (request.status) {
      'open' => (AppColors.orange, AppColors.orangeLight),
      'in_progress' => (AppColors.primary, AppColors.tint),
      'resolved' => (AppColors.green, AppColors.greenLight),
      _ => (AppColors.textGrey, const Color(0xFFEDEFF3)),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
      child: Text(request.statusLabel,
          style: TextStyle(color: fg, fontSize: 11, fontWeight: FontWeight.w700)),
    );
  }
}

/// context.l10n.raiseRequest form. Returns the new request, or null when cancelled.
Future<SupportRequest?> showRaiseRequestDialog(BuildContext context) {
  final subject = TextEditingController();
  final message = TextEditingController();
  var category = 'booking';
  var busy = false;
  return showDialog<SupportRequest>(
    context: context,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setLocal) => AlertDialog(
        title: Text(context.l10n.raiseRequest),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<String>(
                initialValue: category,
                decoration: InputDecoration(labelText: context.l10n.category),
                items: SupportRequest.categoryKeys
                    .map((k) => DropdownMenuItem(
                        value: k, child: Text(SupportRequest.categoryName(k))))
                    .toList(),
                onChanged: (v) => setLocal(() => category = v ?? 'other'),
              ),
              TextField(
                controller: subject,
                maxLength: 120,
                decoration: InputDecoration(
                    labelText: context.l10n.subject, hintText: context.l10n.subjectHint),
              ),
              TextField(
                controller: message,
                maxLines: 4,
                maxLength: 2000,
                decoration: InputDecoration(
                    labelText: context.l10n.describeProblem,
                    hintText: context.l10n.describeProblemHint),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: Text(context.l10n.cancel)),
          ElevatedButton(
            onPressed: busy
                ? null
                : () async {
                    if (subject.text.trim().length < 5) {
                      supportToast(context, context.l10n.subjectMin);
                      return;
                    }
                    if (message.text.trim().length < 10) {
                      supportToast(context, context.l10n.describeMin);
                      return;
                    }
                    setLocal(() => busy = true);
                    try {
                      final r = await ContentApi.instance.createRequest(
                        category: category,
                        subject: subject.text,
                        message: message.text,
                      );
                      if (ctx.mounted) Navigator.pop(ctx, r);
                      if (context.mounted) {
                        supportToast(context,
                            context.l10n.requestRaised(r.ticketNo));
                      }
                    } catch (e) {
                      setLocal(() => busy = false);
                      if (context.mounted) supportToast(context, supportError(e));
                    }
                  },
            child: Text(busy ? context.l10n.sending : context.l10n.submit),
          ),
        ],
      ),
    ),
  );
}
