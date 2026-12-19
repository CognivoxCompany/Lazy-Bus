import 'package:flutter/material.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';

import '../../../../core/network/api_client.dart';
import '../../../../core/network/booking_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class PaymentScreen extends StatefulWidget {
  const PaymentScreen({super.key});

  @override
  State<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends State<PaymentScreen> {
  final _draft = BookingDraft.instance;
  final _api = BookingApi.instance;
  final _razorpay = Razorpay();
  int _method = 0;
  bool _busy = false;
  bool _paid = false;

  /// Open checkout (seats reserved) that a retry can pay again.
  CheckoutInfo? _checkout;

  static const _methodKeys = ['upi', 'card', 'netbanking', 'wallet'];

  @override
  void initState() {
    super.initState();
    _razorpay.on(Razorpay.EVENT_PAYMENT_SUCCESS, _onSuccess);
    _razorpay.on(Razorpay.EVENT_PAYMENT_ERROR, _onError);
    _razorpay.on(Razorpay.EVENT_EXTERNAL_WALLET, (_) {});
  }

  @override
  void dispose() {
    _razorpay.clear();
    final c = _checkout;
    final bus = _draft.bus;
    if (!_paid && c != null && bus != null) {
      // Back to the summary without paying: free the reserved seats and hold
      // them again, so the customer can come back and pay.
      () async {
        try {
          await _api.abandon(c.id);
          _draft.holdExpiresAt = await _api.holdSeats(
            bus.scheduleId,
            bus.travelDate,
            _draft.seats,
            boarding: _draft.boardingName,
            dropping: _draft.droppingName,
          );
        } catch (_) {}
      }();
    }
    super.dispose();
  }

  void _toast(String msg) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg)));

  Future<void> _pay() async {
    if (_busy) return;
    if (_draft.bus == null ||
        _draft.seats.isEmpty ||
        _draft.passengers.isEmpty) {
      _toast(context.l10n.selectSeatsAddPassengers);
      return;
    }
    setState(() => _busy = true);
    try {
      var c = _checkout;
      if (c == null || !c.open) {
        if (c != null) await _api.abandon(c.id).catchError((_) {});
        c = await _api.checkout(_draft, _methodKeys[_method]);
        _checkout = c;
      }
      _open(c);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _busy = false);
      if (e.message.contains('expired') || e.status == 409) {
        await _seatsGone(e.message);
        return;
      }
      _toast(e.message);
      // A failed checkout frees the seats; hold them again for a retry.
      _checkout = null;
      final bus = _draft.bus!;
      _api
          .holdSeats(
            bus.scheduleId,
            bus.travelDate,
            _draft.seats,
            boarding: _draft.boardingName,
            dropping: _draft.droppingName,
          )
          .then((t) => _draft.holdExpiresAt = t)
          .catchError((_) => null);
    } catch (e) {
      if (!mounted) return;
      setState(() => _busy = false);
      _toast('$e');
    }
  }

  void _open(CheckoutInfo c) {
    final p = c.payment;
    final prefill = (p['prefill'] as Map?)?.cast<String, dynamic>() ?? {};
    _razorpay.open({
      'key': p['keyId'],
      'order_id': p['orderId'],
      'amount': p['amount'],
      'currency': p['currency'] ?? 'INR',
      'name': p['name'] ?? 'LazyBus',
      'description': p['description'] ?? '',
      'timeout': 600,
      'prefill': {...prefill, 'method': _methodKeys[_method]},
      'theme': {'color': '#1E4FD8'},
    });
  }

  /// Seats were taken or the hold ran out: pick seats again.
  Future<void> _seatsGone(String msg) async {
    _checkout = null;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(context.l10n.selectSeatsAgain),
        content: Text(msg),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(context.l10n.ok),
          ),
        ],
      ),
    );
    if (!mounted) return;
    _draft.holdExpiresAt = null;
    Navigator.popUntil(
      context,
      (r) => r.settings.name == '/seats' || r.isFirst,
    );
  }

  Future<void> _onSuccess(PaymentSuccessResponse r) async {
    final c = _checkout;
    if (c == null) return;
    _paid = true;
    try {
      final booking = await _api.verifyPayment(
        c.id,
        orderId: r.orderId ?? '',
        paymentId: r.paymentId ?? '',
        signature: r.signature ?? '',
      );
      _done(booking);
    } catch (e) {
      // The payment went through; the server may still have confirmed it.
      try {
        if (await _api.checkoutStatus(c.id) == 'paid') {
          _done(await _api.booking(c.id));
          return;
        }
      } catch (_) {}
      if (!mounted) return;
      setState(() => _busy = false);
      await showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(context.l10n.paymentReceived),
          content: Text(
            context.l10n.paymentNotConfirmed('$e', r.paymentId ?? ''),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: Text(context.l10n.ok),
            ),
          ],
        ),
      );
    }
  }

  void _done(Booking booking) {
    if (!mounted) return;
    _checkout = null;
    _draft
      ..seats = []
      ..passengers = []
      ..couponCode = ''
      ..quote = null
      ..holdExpiresAt = null;
    Navigator.pushNamedAndRemoveUntil(
      context,
      '/booking-success',
      (r) => r.settings.name == '/home' || r.isFirst,
      arguments: booking,
    );
  }

  void _onError(PaymentFailureResponse r) {
    if (!mounted) return;
    setState(() => _busy = false);
    final cancelled = r.code == Razorpay.PAYMENT_CANCELLED;
    _toast(
      cancelled
          ? context.l10n.paymentCancelledSeats
          : context.l10n.paymentFailedMsg(
              r.message ?? context.l10n.pleaseTryAgain,
            ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final q = _draft.quote;
    final seatFare = q?.seatTotal ?? _draft.seatFare;
    final discount = q?.discount ?? 0;
    final total = _draft.total;

    final methods = [
      (Icons.qr_code_2_rounded, 'UPI', context.l10n.payMethodUpiDesc, true),
      (
        Icons.credit_card_rounded,
        context.l10n.payMethodCard,
        context.l10n.payMethodCardDesc,
        false,
      ),
      (
        Icons.account_balance_rounded,
        context.l10n.payMethodNetBanking,
        context.l10n.payMethodNetBankingDesc,
        false,
      ),
      (
        Icons.account_balance_wallet_outlined,
        context.l10n.payMethodWallets,
        context.l10n.payMethodWalletsDesc,
        false,
      ),
    ];

    final upiApps = [
      ('G Pay', AppColors.primary),
      ('PhonePe', AppColors.purple),
      ('Paytm', const Color(0xFF00BAF2)),
      ('Amazon Pay', AppColors.orange),
      ('MobiKwik', const Color(0xFF0055B8)),
    ];

    return HeaderScaffold(
      title: context.l10n.payment,
      subtitle: context.l10n.paymentSubtitle,
      headerHeight: 185,
      bottomBar: BottomPriceBar(
        amount: money(total),
        label: context.l10n.totalPayable,
        middle: FittedBox(
          fit: BoxFit.scaleDown,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.verified_user, color: AppColors.green, size: 17),
              SizedBox(width: 4),
              Text(
                context.l10n.securePayment,
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
            ],
          ),
        ),
        buttonText: _busy
            ? context.l10n.pleaseWaitDots
            : context.l10n.payAmount(money(total)),
        onTap: _pay,
      ),
      children: [
        SectionCard(
          title: context.l10n.bookingSummary,
          icon: Icons.confirmation_number_outlined,
          trailing: InkWell(
            onTap: () => Navigator.pop(context),
            child: Text(
              context.l10n.viewDetails,
              style: TextStyle(
                color: AppColors.primary,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                flex: 5,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${bus.depPlace} → ${bus.arrPlace}',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 13.5,
                      ),
                    ),
                    const SizedBox(height: 6),
                    _SmallLine(
                      Icons.calendar_today_outlined,
                      prettyDate(
                        bus.travelDate.isNotEmpty
                            ? bus.travelDate
                            : apiDate(_draft.date),
                      ),
                    ),
                    _SmallLine(
                      Icons.people_outline,
                      context.l10n.passengersCount(_draft.seats.length),
                    ),
                    _SmallLine(
                      Icons.event_seat_outlined,
                      context.l10n.seatsList(_draft.seats.join(', ')),
                    ),
                  ],
                ),
              ),
              Container(width: 1, height: 78, color: AppColors.border),
              const SizedBox(width: 10),
              Expanded(
                flex: 4,
                child: Column(
                  children: [
                    _miniRow(context.l10n.seatFare, rupee(seatFare)),
                    _miniRow(
                      context.l10n.convenienceFee,
                      money(q?.convenienceFee ?? _draft.convenienceFee),
                    ),
                    if (q != null && q.gst > 0) _miniRow('GST', money(q.gst)),
                    if (discount > 0)
                      _miniRow(
                        context.l10n.discountCode(q!.couponCode),
                        '- ${money(discount)}',
                        color: AppColors.green,
                      ),
                    const Divider(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Text(
                            context.l10n.totalPayable,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 12.5,
                            ),
                          ),
                        ),
                        const SizedBox(width: 4),
                        Text(
                          money(total),
                          style: const TextStyle(
                            fontWeight: FontWeight.w900,
                            fontSize: 15,
                            color: AppColors.orange,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        SectionCard(
          title: context.l10n.selectPaymentMethod,
          icon: Icons.account_balance_wallet_outlined,
          child: Column(
            children: [
              ...List.generate(methods.length, (i) {
                final m = methods[i];
                final sel = _method == i;
                return InkWell(
                  onTap: _busy ? null : () => setState(() => _method = i),
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: sel
                          ? AppColors.tint.withValues(alpha: 0.4)
                          : AppColors.surface,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: sel ? AppColors.primary : AppColors.border,
                        width: sel ? 1.6 : 1,
                      ),
                    ),
                    child: Row(
                      children: [
                        RadioDot(selected: sel, color: AppColors.primary),
                        const SizedBox(width: 12),
                        Icon(m.$1, color: AppColors.primary, size: 28),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Wrap(
                                spacing: 8,
                                runSpacing: 4,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  Text(
                                    m.$2,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 15,
                                    ),
                                  ),
                                  if (m.$4)
                                    Pill(
                                      context.l10n.recommended,
                                      fontSize: 10.5,
                                    ),
                                ],
                              ),
                              Text(
                                m.$3,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: AppColors.textGrey,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Icon(Icons.chevron_right),
                      ],
                    ),
                  ),
                );
              }),
              const SizedBox(height: 6),
              Row(
                children: upiApps
                    .map(
                      (u) => Expanded(
                        child: Container(
                          margin: const EdgeInsets.symmetric(horizontal: 3),
                          padding: const EdgeInsets.symmetric(vertical: 8),
                          decoration: BoxDecoration(
                            color: AppColors.background,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: AppColors.border),
                          ),
                          child: Column(
                            children: [
                              Icon(
                                Icons.payments_outlined,
                                color: u.$2,
                                size: 20,
                              ),
                              const SizedBox(height: 2),
                              Text(
                                u.$1,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    )
                    .toList(),
              ),
            ],
          ),
        ),
        AppCard(
          color: AppColors.greenLight,
          borderColor: AppColors.greenBorder,
          child: Row(
            children: [
              Icon(Icons.verified_user, color: AppColors.green, size: 28),
              SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      context.l10n.securePayment100,
                      style: TextStyle(
                        color: AppColors.green,
                        fontWeight: FontWeight.w800,
                        fontSize: 14.5,
                      ),
                    ),
                    Text(
                      context.l10n.paymentProtected,
                      style: TextStyle(fontSize: 12),
                    ),
                  ],
                ),
              ),
              Icon(Icons.lock_outline, color: AppColors.green),
            ],
          ),
        ),
      ],
    );
  }

  Widget _miniRow(String k, String v, {Color? color}) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 2),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Flexible(
          child: Text(
            k,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 11.5, color: color),
          ),
        ),
        Text(
          v,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: color ?? AppColors.textDark,
          ),
        ),
      ],
    ),
  );
}

class _SmallLine extends StatelessWidget {
  final IconData icon;
  final String text;
  const _SmallLine(this.icon, this.text);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 3),
      child: Row(
        children: [
          Icon(icon, size: 14, color: AppColors.textGrey),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              text,
              style: TextStyle(fontSize: 12, color: AppColors.textDark),
            ),
          ),
        ],
      ),
    );
  }
}
