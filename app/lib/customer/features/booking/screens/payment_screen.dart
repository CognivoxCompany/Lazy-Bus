import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class PaymentScreen extends StatefulWidget {
  const PaymentScreen({super.key});

  @override
  State<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends State<PaymentScreen> {
  final _draft = BookingDraft.instance;
  int _method = 0;

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final q = _draft.quote;
    final seatFare = q?.seatTotal ?? bus.price * _draft.seats.length;
    final discount = q?.discount ?? 0;
    final total = _draft.total;

    final methods = [
      (Icons.qr_code_2_rounded, 'UPI', 'Pay using Google Pay, PhonePe, Paytm, etc.', true),
      (Icons.credit_card_rounded, 'Credit / Debit Card', 'Visa, Mastercard, Rupay & more', false),
      (Icons.account_balance_rounded, 'Net Banking', 'All major banks supported', false),
      (Icons.account_balance_wallet_outlined, 'Wallets', 'Paytm, Amazon Pay, Mobikwik & more', false),
    ];

    final upiApps = [
      ('G Pay', AppColors.primary),
      ('PhonePe', AppColors.purple),
      ('Paytm', const Color(0xFF00BAF2)),
      ('Amazon Pay', AppColors.orange),
      ('MobiKwik', const Color(0xFF0055B8)),
    ];

    return HeaderScaffold(
      title: 'Payment',
      subtitle: 'Complete your booking securely',
      headerHeight: 185,
      bottomBar: BottomPriceBar(
        amount: money(total),
        label: 'Total Payable',
        middle: const FittedBox(
          fit: BoxFit.scaleDown,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.verified_user, color: AppColors.green, size: 17),
              SizedBox(width: 4),
              Text('Secure Payment',
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
            ],
          ),
        ),
        buttonText: 'Pay ${money(total)}',
        onTap: () => Navigator.pushNamedAndRemoveUntil(
            context, '/booking-success', (r) => r.settings.name == '/home'),
      ),
      children: [
        SectionCard(
          title: 'Booking Summary',
          icon: Icons.confirmation_number_outlined,
          trailing: InkWell(
            onTap: () => Navigator.pop(context),
            child: const Text('View Details >',
                style: TextStyle(
                    color: AppColors.primary, fontWeight: FontWeight.w700)),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                flex: 5,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${bus.depPlace} → ${bus.arrPlace}',
                        style: const TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 13.5)),
                    const SizedBox(height: 6),
                    const _SmallLine(Icons.calendar_today_outlined, 'Wed, 10 Dec 2026'),
                    _SmallLine(Icons.people_outline, '${_draft.seats.length} Passengers'),
                    _SmallLine(Icons.event_seat_outlined, 'Seats: ${_draft.seats.join(', ')}'),
                  ],
                ),
              ),
              Container(width: 1, height: 78, color: AppColors.border),
              const SizedBox(width: 10),
              Expanded(
                flex: 4,
                child: Column(
                  children: [
                    _miniRow('Seat Fare', rupee(seatFare)),
                    _miniRow('Convenience Fee',
                        money(q?.convenienceFee ?? _draft.convenienceFee)),
                    if (q != null && q.gst > 0)
                      _miniRow('GST', money(q.gst)),
                    if (discount > 0)
                      _miniRow('Discount (${q!.couponCode})',
                          '- ${money(discount)}',
                          color: AppColors.green),
                    const Divider(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Flexible(
                          child: Text('Total Payable',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                  fontWeight: FontWeight.w800, fontSize: 12.5)),
                        ),
                        const SizedBox(width: 4),
                        Text(money(total),
                            style: const TextStyle(
                                fontWeight: FontWeight.w900,
                                fontSize: 15,
                                color: AppColors.orange)),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        SectionCard(
          title: 'Select Payment Method',
          icon: Icons.account_balance_wallet_outlined,
          child: Column(
            children: [
              ...List.generate(methods.length, (i) {
                final m = methods[i];
                final sel = _method == i;
                return InkWell(
                  onTap: () => setState(() => _method = i),
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: sel
                          ? AppColors.tint.withValues(alpha: 0.4)
                          : Colors.white,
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
                                  Text(m.$2,
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                          fontSize: 15)),
                                  if (m.$4)
                                    const Pill('Recommended', fontSize: 10.5),
                                ],
                              ),
                              Text(m.$3,
                                  style: const TextStyle(
                                      fontSize: 12, color: AppColors.textGrey)),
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
                    .map((u) => Expanded(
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
                                Icon(Icons.payments_outlined,
                                    color: u.$2, size: 20),
                                const SizedBox(height: 2),
                                Text(u.$1,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w700)),
                              ],
                            ),
                          ),
                        ))
                    .toList(),
              ),
            ],
          ),
        ),
        AppCard(
          color: AppColors.greenLight,
          borderColor: const Color(0xFFBBE7C6),
          child: const Row(
            children: [
              Icon(Icons.verified_user, color: AppColors.green, size: 28),
              SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('100% Secure Payment',
                        style: TextStyle(
                            color: AppColors.green,
                            fontWeight: FontWeight.w800,
                            fontSize: 14.5)),
                    Text(
                        'Your payment is protected with industry standard encryption.',
                        style: TextStyle(fontSize: 12)),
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
                child: Text(k,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 11.5, color: color))),
            Text(v,
                style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: color ?? AppColors.textDark)),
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
              child: Text(text,
                  style: const TextStyle(fontSize: 12, color: AppColors.textDark))),
        ],
      ),
    );
  }
}
