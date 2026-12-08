import 'package:flutter/material.dart';

import '../../../../core/network/api_client.dart';
import '../../../../core/network/catalog_api.dart';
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
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _ensurePoints();
  }

  /// Opened straight from "Select Seats": the trip's stops aren't loaded yet.
  Future<void> _ensurePoints() async {
    final bus = _draft.bus;
    if (bus == null || bus.scheduleId.isEmpty || bus.hasPoints) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final d = await CatalogApi.instance.tripDetails(
        bus.scheduleId,
        bus.travelDate,
      );
      _draft.selectBus(d.bus);
    } catch (e) {
      _error = e is ApiException ? e.message : 'Could not load the stops.';
    }
    if (mounted) setState(() => _loading = false);
  }

  bool get _live => _draft.bus?.hasPoints ?? false;
  List<StopPoint> get _boarding =>
      _live ? _draft.bus!.boardingPoints : DummyData.boardingPoints;
  List<StopPoint> get _dropping =>
      _live ? _draft.bus!.droppingPoints : DummyData.droppingPoints;

  /// Dropping points after the chosen boarding point (indexes into [_dropping]).
  List<int> get _droppingChoices {
    final all = _dropping;
    if (!_live) return List.generate(all.length, (i) => i);
    final from = _draft.boardingPoint!.sortKey;
    return [
      for (var i = 0; i < all.length; i++)
        if (all[i].sortKey > from) i,
    ];
  }

  void _pickBoarding(int i) {
    setState(() {
      _draft.boardingIndex = i;
      final choices = _droppingChoices;
      if (choices.isNotEmpty && !choices.contains(_draft.droppingIndex)) {
        _draft.droppingIndex = choices.last;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final dropChoices = _droppingChoices;
    final noSeats = _draft.seats.isEmpty;
    final seatsText = noSeats ? '—' : _draft.seats.join(', ');

    return HeaderScaffold(
      title: 'Boarding & Dropping',
      subtitle: 'Select your preferred boarding and dropping points',
      headerHeight: 190,
      bottomBar: Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(
          16,
          10,
          16,
          12 + MediaQuery.of(context).padding.bottom,
        ),
        child: GradientButton(
          label: noSeats ? 'Select Seats' : 'Continue to Passenger Details',
          trailingIcon: Icons.arrow_forward,
          onTap: () {
            if (_loading || _error != null) return;
            if (noSeats) {
              // Opened from Bus Details before picking seats: seats come
              // first, then this screen again.
              Navigator.pushReplacementNamed(context, '/seats');
              return;
            }
            Navigator.pushNamed(context, '/passenger-details');
          },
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
                  value: seatsText,
                ),
                InfoItem(
                  icon: Icons.people_outline,
                  label: 'Passengers',
                  value: '${_draft.seats.length} Adults',
                ),
                InfoItem(
                  icon: Icons.confirmation_number_outlined,
                  label: 'Total Fare',
                  value: money(_draft.total),
                  valueColor: AppColors.orange,
                  valueSize: 18,
                ),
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
                child: Text(
                  'Where will you board the bus?',
                  style: TextStyle(fontSize: 13, color: AppColors.textGrey),
                ),
              ),
              if (_loading)
                const Padding(
                  padding: EdgeInsets.all(20),
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (_error != null)
                Padding(
                  padding: const EdgeInsets.all(8),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          _error!,
                          style: const TextStyle(color: AppColors.red),
                        ),
                      ),
                      TextButton(
                        onPressed: _ensurePoints,
                        child: const Text('Retry'),
                      ),
                    ],
                  ),
                )
              else
                ...List.generate(_boarding.length, (i) {
                  final p = _boarding[i];
                  final sel = _draft.boardingIndex == i;
                  return _stopTile(
                    p: p,
                    selected: sel,
                    onTap: () => _pickBoarding(i),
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
                child: Text(
                  'Where will you get down from the bus?',
                  style: TextStyle(fontSize: 13, color: AppColors.textGrey),
                ),
              ),
              if (!_loading && _error == null)
                ...dropChoices.map((i) {
                  final p = _dropping[i];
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
                  Text(
                    p.name,
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 15,
                    ),
                  ),
                  Text(
                    p.address,
                    style: const TextStyle(
                      fontSize: 12.5,
                      color: AppColors.textGrey,
                    ),
                  ),
                ],
              ),
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  p.time,
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 14,
                  ),
                ),
                if (p.dayOffset > 0)
                  Text(
                    '+${p.dayOffset} Day',
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppColors.orange,
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
