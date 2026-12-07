import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class BookingHistoryScreen extends StatefulWidget {
  const BookingHistoryScreen({super.key});

  @override
  State<BookingHistoryScreen> createState() => _BookingHistoryScreenState();
}

class _BookingHistoryScreenState extends State<BookingHistoryScreen> {
  final _searchCtrl = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final filtered = DummyData.bookings.where((b) {
      if (_query.isEmpty) return true;
      final q = _query.toLowerCase();
      return b.pnr.toLowerCase().contains(q) ||
          b.operator.toLowerCase().contains(q) ||
          b.fromCity.toLowerCase().contains(q) ||
          b.toCity.toLowerCase().contains(q);
    }).toList();

    return HeaderScaffold(
      title: 'Booking History',
      subtitle: 'Your complete travel and booking records',
      headerHeight: 190,
      children: [
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _searchCtrl,
                onChanged: (v) => setState(() => _query = v),
                decoration: InputDecoration(
                  hintText: 'Search by Booking ID, Route or Operator',
                  prefixIcon: const Icon(Icons.search),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(26),
                    borderSide: const BorderSide(color: AppColors.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(26),
                    borderSide: const BorderSide(color: AppColors.border),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: AppColors.border),
              ),
              child: const Row(
                children: [
                  Icon(Icons.filter_alt_outlined, size: 19),
                  SizedBox(width: 4),
                  Text('Filter', style: TextStyle(fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        const Row(
          children: [
            StatBox(
              icon: Icons.directions_bus_rounded,
              value: '24',
              label: 'Total Bookings',
              color: AppColors.primary,
              bg: AppColors.tint,
            ),
            StatBox(
              icon: Icons.check_circle,
              value: '16',
              label: 'Completed',
              color: AppColors.green,
              bg: AppColors.greenLight,
            ),
            StatBox(
              icon: Icons.calendar_today,
              value: '5',
              label: 'Upcoming',
              color: AppColors.primary,
              bg: Color(0xFFEDF2FD),
            ),
            StatBox(
              icon: Icons.cancel_outlined,
              value: '3',
              label: 'Cancelled',
              color: AppColors.red,
              bg: AppColors.redLight,
            ),
          ],
        ),
        const SizedBox(height: 14),
        const Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Text('All Booking History',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
            ),
            SizedBox(width: 8),
            Text('↑↓ Newest First v',
                style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
          ],
        ),
        const SizedBox(height: 10),
        ...filtered.map((b) => AppCard(
              onTap: () =>
                  Navigator.pushNamed(context, '/ticket', arguments: b),
              child: Column(
                children: [
                  OperatorHeader(
                    operator: b.operator,
                    type: b.type,
                    color: b.color,
                    trailing: StatusChip(
                      b.status,
                      travelledLabel: b.status == BookingStatus.completed,
                    ),
                  ),
                  const SizedBox(height: 10),
                  JourneyRow(b, compact: true),
                  const Divider(height: 18),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Seats: ${b.seats}   ',
                            style: const TextStyle(fontSize: 12.5)),
                        Text('Passengers: ${b.passengers}   ',
                            style: const TextStyle(fontSize: 12.5)),
                        Text('PNR: ${b.pnr}   ',
                            style: const TextStyle(fontSize: 12.5)),
                        Text(rupee(b.amount),
                            style: const TextStyle(
                                fontWeight: FontWeight.w900,
                                color: AppColors.green)),
                      ],
                    ),
                  ),
                ],
              ),
            )),
        AppCard(
          color: AppColors.tint,
          child: const Row(
            children: [
              Icon(Icons.info_outline, color: AppColors.primary),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Booking history shows your past, upcoming and cancelled bookings with payment and refund details.',
                  style: TextStyle(fontSize: 12.5),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
