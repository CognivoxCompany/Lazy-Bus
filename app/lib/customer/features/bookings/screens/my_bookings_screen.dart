import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class MyBookingsScreen extends StatefulWidget {
  final bool inShell;
  const MyBookingsScreen({super.key, this.inShell = false});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends State<MyBookingsScreen> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    final tabs = ['All (12)', 'Upcoming (3)', 'Completed (7)', 'Cancelled (2)'];
    final list = DummyData.bookings.where((b) {
      if (_tab == 1) return b.status == BookingStatus.upcoming;
      if (_tab == 2) return b.status == BookingStatus.completed;
      if (_tab == 3) return b.status == BookingStatus.cancelled;
      return true;
    }).toList();

    return HeaderScaffold(
      title: 'My Bookings',
      subtitle: 'Manage your bus tickets, track, cancel or download',
      showBack: !widget.inShell,
      showMenu: widget.inShell,
      showBell: true,
      headerHeight: 195,
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: List.generate(tabs.length, (i) {
              final active = _tab == i;
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: InkWell(
                  onTap: () => setState(() => _tab = i),
                  borderRadius: BorderRadius.circular(22),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 14, vertical: 9),
                    decoration: BoxDecoration(
                      color: active ? AppColors.primary : Colors.white,
                      borderRadius: BorderRadius.circular(22),
                      border: Border.all(
                          color: active ? AppColors.primary : AppColors.border),
                    ),
                    child: Text(
                      tabs[i],
                      style: TextStyle(
                        color: active ? Colors.white : AppColors.textDark,
                        fontWeight: FontWeight.w700,
                        fontSize: 13,
                      ),
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
        const SizedBox(height: 12),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton.icon(
            onPressed: () => Navigator.pushNamed(context, '/history'),
            icon: const Icon(Icons.history, size: 18),
            label: const Text('View Full Booking History'),
          ),
        ),
        ...list.map((b) => _bookingCard(context, b)),
      ],
    );
  }

  Widget _bookingCard(BuildContext context, Booking b) {
    return AppCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        children: [
          OperatorHeader(
            operator: b.operator,
            type: b.type,
            color: b.color,
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                StatusChip(b.status),
                const SizedBox(width: 4),
                const Icon(Icons.more_vert, size: 20, color: AppColors.textGrey),
              ],
            ),
          ),
          const SizedBox(height: 12),
          JourneyRow(b),
          const Divider(height: 20),
          InfoStrip([
            InfoItem(
                icon: Icons.event_seat_outlined,
                label: 'Seats',
                value: b.seats,
                valueSize: 13.5),
            InfoItem(
                icon: Icons.people_outline,
                label: 'Passengers',
                value: '${b.passengers}',
                valueSize: 14),
            InfoItem(
                icon: Icons.confirmation_number_outlined,
                label: 'PNR',
                value: b.pnr,
                valueSize: 12.5),
            b.status == BookingStatus.cancelled
                ? Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Text('Refunded',
                          style: TextStyle(
                              fontSize: 11,
                              color: AppColors.green,
                              fontWeight: FontWeight.w700)),
                      Text(rupee(b.amount),
                          style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                              color: AppColors.green)),
                    ],
                  )
                : Text(rupee(b.amount),
                    style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w900,
                        color: AppColors.green)),
          ]),
          if (b.status != BookingStatus.cancelled) ...[
            const SizedBox(height: 12),
            if (b.status == BookingStatus.upcoming)
              Row(
                children: [
                  Expanded(
                    child: OutlineBtn(
                      label: 'View Ticket',
                      icon: Icons.visibility_outlined,
                      height: 36,
                      fontSize: 11.5,
                      onTap: () =>
                          Navigator.pushNamed(context, '/ticket', arguments: b),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: OutlineBtn(
                      label: 'Track Bus',
                      icon: Icons.location_on_outlined,
                      height: 36,
                      fontSize: 11.5,
                      onTap: () => showComingSoon(context, 'Live bus tracking'),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: OutlineBtn(
                      label: 'Cancel',
                      icon: Icons.cancel_outlined,
                      color: AppColors.red,
                      height: 36,
                      fontSize: 11.5,
                      onTap: () => showComingSoon(context, 'Ticket cancel'),
                    ),
                  ),
                ],
              )
            else
              Row(
                children: [
                  Expanded(
                    child: OutlineBtn(
                      label: 'View Ticket',
                      icon: Icons.visibility_outlined,
                      height: 38,
                      fontSize: 13,
                      onTap: () =>
                          Navigator.pushNamed(context, '/ticket', arguments: b),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlineBtn(
                      label: 'Download PDF',
                      icon: Icons.download_rounded,
                      height: 38,
                      fontSize: 13,
                      onTap: () => showComingSoon(context, 'PDF download'),
                    ),
                  ),
                ],
              ),
          ],
        ],
      ),
    );
  }
}
