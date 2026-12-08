import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class BookingSummaryScreen extends StatefulWidget {
  const BookingSummaryScreen({super.key});

  @override
  State<BookingSummaryScreen> createState() => _BookingSummaryScreenState();
}

class _BookingSummaryScreenState extends State<BookingSummaryScreen> {
  final _draft = BookingDraft.instance;
  final _couponCtrl = TextEditingController();
  String? _couponMsg;
  bool _couponError = false;

  @override
  void initState() {
    super.initState();
    _draft.coupon ??= DummyData.coupons.first;
    _couponCtrl.text = _draft.coupon?.code ?? '';
  }

  @override
  void dispose() {
    _couponCtrl.dispose();
    super.dispose();
  }

  void _applyCode(String code) {
    final upper = code.trim().toUpperCase();
    final found = DummyData.coupons.where((c) => c.code == upper).toList();
    setState(() {
      if (found.isEmpty) {
        _couponError = true;
        _couponMsg = 'Invalid or expired coupon code';
        _draft.coupon = null;
      } else {
        _couponError = false;
        _draft.coupon = found.first;
        _couponCtrl.text = found.first.code;
        _couponMsg = '${found.first.code} applied! Saved ${rupee(found.first.discount)}';
      }
    });
  }

  void _showOffersSheet() {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Available Offers',
                style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
            const SizedBox(height: 12),
            ...DummyData.coupons.map((c) => AppCard(
                  onTap: () {
                    Navigator.pop(ctx);
                    _applyCode(c.code);
                  },
                  child: Row(
                    children: [
                      const Icon(Icons.local_offer_outlined,
                          color: AppColors.orange),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${c.code} • ${c.title}',
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800)),
                            Text(c.description,
                                style: const TextStyle(
                                    fontSize: 12, color: AppColors.textGrey)),
                          ],
                        ),
                      ),
                      const Text('Apply',
                          style: TextStyle(
                              color: AppColors.primary,
                              fontWeight: FontWeight.w800)),
                    ],
                  ),
                )),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final bStop = _draft.boardingPoint ?? DummyData.boardingPoints[_draft.boardingIndex.clamp(0, DummyData.boardingPoints.length - 1)];
    final dStop = _draft.droppingPoint ?? DummyData.droppingPoints[_draft.droppingIndex.clamp(0, DummyData.droppingPoints.length - 1)];
    final seatFare = bus.price * _draft.seats.length;
    final discount = _draft.coupon?.discount ?? 0;
    final total = seatFare + BookingDraft.convenienceFee - discount;

    return HeaderScaffold(
      title: 'Booking Summary',
      subtitle: 'Review your booking and apply offers',
      headerHeight: 190,
      bottomBar: BottomPriceBar(
        amount: rupee(total),
        label: 'Total Amount',
        middle: const FittedBox(
          fit: BoxFit.scaleDown,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.info_outline, size: 17, color: AppColors.primary),
              SizedBox(width: 4),
              Text('Fare Rules',
                  style: TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w700,
                      fontSize: 13)),
            ],
          ),
        ),
        buttonText: 'Proceed to Payment',
        onTap: () => Navigator.pushNamed(context, '/payment'),
      ),
      children: [
        AppCard(
          child: Column(
            children: [
              OperatorHeader.bus(bus),
              const SizedBox(height: 12),
              TimeRow.bus(bus),
              const Divider(height: 22),
              InfoStrip([
                InfoItem(
                    icon: Icons.event_seat_outlined,
                    label: 'Seats',
                    value: _draft.seats.join(', ')),
                InfoItem(
                    icon: Icons.location_on_outlined,
                    label: 'Boarding',
                    value: bStop.name,
                    extra: bStop.time,
                    valueSize: 13.5),
                InfoItem(
                    icon: Icons.location_on,
                    iconColor: AppColors.red,
                    label: 'Dropping',
                    value: dStop.name,
                    extra: dStop.time,
                    valueSize: 13.5),
              ]),
            ],
          ),
        ),
        SectionCard(
          title: 'Passenger Details (${_draft.passengers.length})',
          icon: Icons.groups_outlined,
          trailing: InkWell(
            onTap: () => Navigator.pop(context),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: AppColors.border),
              ),
              child: const Row(
                children: [
                  Icon(Icons.edit, size: 15, color: AppColors.primary),
                  SizedBox(width: 4),
                  Text('Edit', style: TextStyle(fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          ),
          child: Column(
            children: List.generate(_draft.passengers.length, (i) {
              final p = _draft.passengers[i];
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(
                  children: [
                    const Icon(Icons.person_outline,
                        color: AppColors.primary, size: 20),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        '${i + 1}. ${p.name}  (${p.gender}, ${p.age})',
                        style: const TextStyle(
                            fontSize: 14.5, fontWeight: FontWeight.w700),
                      ),
                    ),
                    if (i == 0) const Pill('Primary'),
                  ],
                ),
              );
            }),
          ),
        ),
        SectionCard(
          title: 'Apply Coupon / Offer',
          icon: Icons.local_offer_outlined,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    flex: 5,
                    child: TextField(
                      controller: _couponCtrl,
                      decoration: const InputDecoration(
                        hintText: 'Enter coupon code',
                        prefixIcon: Icon(Icons.confirmation_number_outlined,
                            color: Color(0xFFE91E63)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  ElevatedButton(
                    onPressed: () => _applyCode(_couponCtrl.text),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 14, vertical: 13),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10)),
                    ),
                    child: const Text('Apply',
                        style: TextStyle(fontWeight: FontWeight.w700)),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    flex: 3,
                    child: InkWell(
                      onTap: _showOffersSheet,
                      borderRadius: BorderRadius.circular(10),
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppColors.orangeLight,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Available Offers',
                                style: TextStyle(
                                    fontSize: 11, fontWeight: FontWeight.w800)),
                            Text('View all offers >',
                                style: TextStyle(
                                    fontSize: 10.5, color: AppColors.primary)),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              if (_couponMsg != null)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    _couponMsg!,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: _couponError ? AppColors.red : AppColors.green,
                    ),
                  ),
                ),
            ],
          ),
        ),
        SectionCard(
          title: 'Fare Details',
          icon: Icons.layers_outlined,
          child: Column(
            children: [
              _fareRow('Seat Fare (${rupee(bus.price)} × ${_draft.seats.length})',
                  rupee(seatFare)),
              const SizedBox(height: 8),
              _fareRow('Convenience Fee', rupee(BookingDraft.convenienceFee)),
              if (_draft.coupon != null) ...[
                const SizedBox(height: 8),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                  decoration: BoxDecoration(
                    color: AppColors.greenLight,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text('Offer Discount (${_draft.coupon!.code})',
                            style: const TextStyle(
                                color: AppColors.green,
                                fontWeight: FontWeight.w700)),
                      ),
                      const SizedBox(width: 8),
                      Text('- ${rupee(discount)}',
                          style: const TextStyle(
                              color: AppColors.green,
                              fontWeight: FontWeight.w800)),
                    ],
                  ),
                ),
              ],
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 10),
                child: DashedDivider(),
              ),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Expanded(
                    child: Text('Total Payable Amount',
                        style:
                            TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  ),
                  Text(rupee(total),
                      style: const TextStyle(
                          fontSize: 21,
                          fontWeight: FontWeight.w900,
                          color: AppColors.orange)),
                ],
              ),
            ],
          ),
        ),
        AppCard(
          color: AppColors.greenLight,
          borderColor: const Color(0xFFBBE7C6),
          child: const Row(
            children: [
              Icon(Icons.verified_user_outlined,
                  color: AppColors.green, size: 28),
              SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Free Cancellation',
                        style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: AppColors.green)),
                    Text('Cancel before 4 hours of departure and get full refund.',
                        style: TextStyle(fontSize: 12.5)),
                  ],
                ),
              ),
              Icon(Icons.chevron_right, color: AppColors.green),
            ],
          ),
        ),
      ],
    );
  }

  Widget _fareRow(String label, String val) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Expanded(child: Text(label, style: const TextStyle(fontSize: 14.5))),
        const SizedBox(width: 8),
        Text(val,
            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
      ],
    );
  }
}
