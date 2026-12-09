import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../core/network/api_client.dart';
import '../../../../core/network/booking_api.dart';
import '../../../../core/network/payments_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../l10n/l10n.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../support/widgets/support_widgets.dart';

/// Profile / Settings → Payment Methods: how you can pay, and every payment and refund.
/// Card and UPI details are never kept by LazyBus (Razorpay handles them), so there is
/// nothing to save or remove here.
class PaymentMethodsScreen extends StatefulWidget {
  const PaymentMethodsScreen({super.key});

  @override
  State<PaymentMethodsScreen> createState() => _PaymentMethodsScreenState();
}

class _PaymentMethodsScreenState extends State<PaymentMethodsScreen> {
  final _api = PaymentsApi.instance;
  String _kind = ''; // '' | payment | refund
  final List<PaymentEntry> _items = [];
  PaymentPage? _last;
  double _paid = 0, _refunded = 0;
  bool _loading = true;
  bool _more = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool next = false}) async {
    setState(() {
      _error = null;
      if (next) {
        _more = true;
      } else {
        _loading = true;
      }
    });
    try {
      final page = await _api.list(
        kind: _kind,
        page: next ? (_last?.page ?? 0) + 1 : 1,
      );
      if (!mounted) return;
      setState(() {
        if (!next) _items.clear();
        _items.addAll(page.items);
        _last = page;
        _paid = page.totalPaid;
        _refunded = page.totalRefunded;
      });
    } catch (e) {
      if (mounted) setState(() => _error = supportError(e));
    } finally {
      if (mounted) {
        setState(() {
          _loading = false;
          _more = false;
        });
      }
    }
  }

  void _setKind(String k) {
    if (k == _kind) return;
    _kind = k;
    _load();
  }

  Future<void> _openTicket(PaymentEntry p) async {
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (_) => const Center(child: CircularProgressIndicator()),
    );
    try {
      final b = await BookingApi.instance.booking(p.bookingId);
      if (!mounted) return;
      Navigator.pop(context);
      Navigator.pushNamed(context, '/ticket', arguments: b);
    } catch (e) {
      if (!mounted) return;
      Navigator.pop(context);
      supportToast(
        context,
        e is ApiException ? e.message : context.l10n.pmCouldNotOpenTicket,
      );
    }
  }

  void _details(PaymentEntry p) {
    showModalBottomSheet<void>(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                p.isRefund ? context.l10n.pmRefundDetails : context.l10n.pmPaymentDetails,
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                '${p.isRefund ? '+ ' : ''}${money(p.amount)}',
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.w900,
                  color: p.isRefund ? AppColors.green : AppColors.textDark,
                ),
              ),
              const SizedBox(height: 12),
              _row(context.l10n.pmStatus, p.failed ? context.l10n.pmFailed : context.l10n.pmSuccessful),
              _row(context.l10n.pmMethod, p.methodLabel),
              _row(context.l10n.pmDate, supportDateTime(p.createdAt)),
              _row(context.l10n.pmTrip, p.route),
              if (p.travelDate.isNotEmpty) _row(context.l10n.pmTravelDate, p.travelDate),
              if (p.bookingNo.isNotEmpty) _row(context.l10n.pmBooking, p.bookingNo),
              if (p.pnr.isNotEmpty) _row(context.l10n.pmPnr, p.pnr),
              if (p.reference.isNotEmpty)
                _row(
                  context.l10n.pmReference,
                  p.reference,
                  onCopy: () {
                    Clipboard.setData(ClipboardData(text: p.reference));
                    Navigator.pop(ctx);
                    supportToast(context, context.l10n.pmReferenceCopied);
                  },
                ),
              if (p.isRefund) ...[
                const SizedBox(height: 8),
                Text(
                  context.l10n.pmRefundNote,
                  style: TextStyle(fontSize: 12.5, color: AppColors.textGrey),
                ),
              ],
              const SizedBox(height: 12),
              if (p.bookingId.isNotEmpty)
                OutlinedButton.icon(
                  onPressed: () {
                    Navigator.pop(ctx);
                    _openTicket(p);
                  },
                  icon: const Icon(Icons.confirmation_number_outlined),
                  label: Text(context.l10n.pmViewTicket),
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _row(String k, String v, {VoidCallback? onCopy}) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 4),
    child: Row(
      children: [
        SizedBox(
          width: 100,
          child: Text(k, style: TextStyle(color: AppColors.textGrey)),
        ),
        Expanded(
          child: Text(v, style: const TextStyle(fontWeight: FontWeight.w600)),
        ),
        if (onCopy != null)
          InkWell(
            onTap: onCopy,
            child: const Padding(
              padding: EdgeInsets.all(4),
              child: Icon(Icons.copy, size: 18, color: AppColors.primary),
            ),
          ),
      ],
    ),
  );

  Widget _method(IconData icon, String label) => Expanded(
    child: Column(
      children: [
        CircleAvatar(
          radius: 22,
          backgroundColor: AppColors.tint,
          child: Icon(icon, color: AppColors.primary),
        ),
        const SizedBox(height: 6),
        Text(
          label,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
        ),
      ],
    ),
  );

  Widget _total(String label, double v, Color color) => Expanded(
    child: AppCard(
      margin: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(fontSize: 12.5, color: AppColors.textGrey),
          ),
          const SizedBox(height: 4),
          Text(
            money(v),
            style: TextStyle(
              fontSize: 19,
              fontWeight: FontWeight.w900,
              color: color,
            ),
          ),
        ],
      ),
    ),
  );

  Widget _chip(String k, String label) => Padding(
    padding: const EdgeInsets.only(right: 8),
    child: ChoiceChip(
      label: Text(label),
      selected: _kind == k,
      onSelected: (_) => _setKind(k),
      selectedColor: AppColors.tint,
      labelStyle: TextStyle(
        color: _kind == k ? AppColors.primary : AppColors.textDark,
        fontWeight: FontWeight.w600,
      ),
      side: BorderSide(
        color: _kind == k ? AppColors.primary : AppColors.border,
      ),
      showCheckmark: false,
    ),
  );

  Widget _entry(PaymentEntry p) => AppCard(
    onTap: () => _details(p),
    padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
    child: Row(
      children: [
        CircleAvatar(
          radius: 21,
          backgroundColor: p.failed
              ? AppColors.redLight
              : p.isRefund
              ? AppColors.greenLight
              : AppColors.tint,
          child: Icon(
            p.failed
                ? Icons.error_outline
                : p.isRefund
                ? Icons.undo_rounded
                : Icons.payments_outlined,
            color: p.failed
                ? AppColors.red
                : p.isRefund
                ? AppColors.green
                : AppColors.primary,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                p.route,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                context.l10n.pmEntryLine(p.isRefund ? context.l10n.pmRefund : context.l10n.pmPaid, p.methodLabel, supportDateTime(p.createdAt)),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 12, color: AppColors.textGrey),
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              '${p.isRefund ? '+ ' : ''}${money(p.amount)}',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w900,
                color: p.isRefund ? AppColors.green : AppColors.textDark,
              ),
            ),
            if (p.failed)
              Pill(
                context.l10n.pmFailed,
                color: AppColors.red,
                bg: AppColors.redLight,
                fontSize: 10.5,
              ),
          ],
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: context.l10n.paymentMethods,
      subtitle: context.l10n.pmSubtitle,
      headerHeight: 180,
      children: [
        AppCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                context.l10n.pmPayYourWay,
                style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  _method(Icons.qr_code_2_rounded, context.l10n.pmUpi),
                  _method(Icons.credit_card, context.l10n.pmCards),
                  _method(Icons.account_balance_outlined, context.l10n.pmNetBanking),
                  _method(Icons.account_balance_wallet_outlined, context.l10n.pmWallets),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    Icons.verified_user_outlined,
                    size: 18,
                    color: AppColors.green,
                  ),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      context.l10n.pmSecureNote,
                      style: TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textGrey,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        Row(
          children: [
            _total(context.l10n.pmTotalPaid, _paid, AppColors.textDark),
            const SizedBox(width: 12),
            _total(context.l10n.pmTotalRefunded, _refunded, AppColors.green),
          ],
        ),
        const SizedBox(height: 16),
        SectionTitle(context.l10n.pmHistory),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _chip('', context.l10n.all),
              _chip('payment', context.l10n.pmPayments),
              _chip('refund', context.l10n.pmRefunds),
            ],
          ),
        ),
        const SizedBox(height: 10),
        if (_loading)
          const Padding(
            padding: EdgeInsets.all(32),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error != null && _items.isEmpty)
          AppCard(
            child: Column(
              children: [
                Icon(
                  Icons.cloud_off_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                const SizedBox(height: 8),
                Text(_error!, textAlign: TextAlign.center),
                TextButton.icon(
                  onPressed: _load,
                  icon: const Icon(Icons.refresh),
                  label: Text(context.l10n.tryAgain),
                ),
              ],
            ),
          )
        else if (_items.isEmpty)
          AppCard(
            child: Column(
              children: [
                Icon(
                  Icons.receipt_long_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                const SizedBox(height: 8),
                Text(
                  _kind == 'refund'
                      ? context.l10n.pmNoRefunds
                      : context.l10n.pmNoPayments,
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          )
        else ...[
          ..._items.map(_entry),
          if (_last?.hasMore == true)
            Center(
              child: _more
                  ? const Padding(
                      padding: EdgeInsets.all(12),
                      child: CircularProgressIndicator(),
                    )
                  : TextButton(
                      onPressed: () => _load(next: true),
                      child: Text(context.l10n.loadMore),
                    ),
            ),
          if (_error != null)
            Text(
              _error!,
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppColors.red),
            ),
        ],
      ],
    );
  }
}
