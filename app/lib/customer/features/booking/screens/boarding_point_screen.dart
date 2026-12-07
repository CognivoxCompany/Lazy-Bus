import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class BoardingPointScreen extends StatefulWidget {
  const BoardingPointScreen({super.key});

  @override
  State<BoardingPointScreen> createState() => _BoardingPointScreenState();
}

class _BoardingPointScreenState extends State<BoardingPointScreen> {
  final _draft = BookingDraft.instance;

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final seatsText = _draft.seats.join(', ');
    final fare = bus.price * _draft.seats.length + BookingDraft.convenienceFee;

    return HeaderScaffold(
      title: 'Boarding & Dropping',
      subtitle: 'Select your preferred boarding and dropping points',
      headerHeight: 190,
      bottomBar: Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(
            16, 10, 16, 12 + MediaQuery.of(context).padding.bottom),
        child: GradientButton(
          label: 'Continue to Passenger Details',
          trailingIcon: Icons.arrow_forward,
          onTap: () => Navigator.pushNamed(context, '/passenger-details'),
        ),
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
                    value: seatsText),
                InfoItem(
                    icon: Icons.people_outline,
                    label: 'Passengers',
                    value: '${_draft.seats.length} Adults'),
                InfoItem(
                    icon: Icons.confirmation_number_outlined,
                    label: 'Total Fare',
                    value: rupee(fare),
                    valueColor: AppColors.orange,
                    valueSize: 18),
              ]),
            ],
          ),
        ),
        SectionCard(
          title: 'Select Boarding Point',
          icon: Icons.location_on,
          iconColor: AppColors.green,
          padding: const EdgeInsets.all(10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Padding(
                padding: EdgeInsets.fromLTRB(6, 0, 6, 8),
                child: Text('Where will you board the bus?',
                    style: TextStyle(fontSize: 13, color: AppColors.textGrey)),
              ),
              ...List.generate(DummyData.boardingPoints.length, (i) {
                final p = DummyData.boardingPoints[i];
                final sel = _draft.boardingIndex == i;
                return _stopTile(
                  p: p,
                  selected: sel,
                  onTap: () => setState(() => _draft.boardingIndex = i),
                );
              }),
            ],
          ),
        ),
        SectionCard(
          title: 'Select Dropping Point',
          icon: Icons.location_on,
          iconColor: AppColors.red,
          padding: const EdgeInsets.all(10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Padding(
                padding: EdgeInsets.fromLTRB(6, 0, 6, 8),
                child: Text('Where will you get down from the bus?',
                    style: TextStyle(fontSize: 13, color: AppColors.textGrey)),
              ),
              ...List.generate(DummyData.droppingPoints.length, (i) {
                final p = DummyData.droppingPoints[i];
                final sel = _draft.droppingIndex == i;
                return _stopTile(
                  p: p,
                  selected: sel,
                  onTap: () => setState(() => _draft.droppingIndex = i),
                );
              }),
            ],
          ),
        ),
      ],
    );
  }

  Widget _stopTile({
    required StopPoint p,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        margin: const EdgeInsets.only(bottom: 6),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 11),
        decoration: BoxDecoration(
          color: selected ? AppColors.orangeLight : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          children: [
            RadioDot(selected: selected),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(p.name,
                      style: const TextStyle(
                          fontWeight: FontWeight.w800, fontSize: 15)),
                  Text(p.address,
                      style: const TextStyle(
                          fontSize: 12.5, color: AppColors.textGrey)),
                ],
              ),
            ),
            Text(p.time,
                style: const TextStyle(
                    fontWeight: FontWeight.w800, fontSize: 14)),
          ],
        ),
      ),
    );
  }
}
