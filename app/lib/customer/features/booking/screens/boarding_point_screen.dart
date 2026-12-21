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
import '../../../../l10n/l10n.dart';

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

  /// Opened straight from 'Select Seats': the trip's stops aren't loaded yet.
  Future<void> _ensurePoints() async {
    final bus = _draft.bus;
    if (bus == null ||
        bus.scheduleId.isEmpty ||
        (bus.hasPoints && bus.fares.isNotEmpty)) {
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final d = await CatalogApi.instance.tripDetails(
        bus.scheduleId,
        bus.travelDate,
        boarding: bus.depPlace,
        dropping: bus.arrPlace,
      );
      _draft.selectBus(d.bus);
    } catch (e) {
      _error = e is ApiException ? e.message : l10nNow.errLoadStops;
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
    final from = _draft.boardingPoint!;
    return [
      for (var i = 0; i < all.length; i++)
        if (from.isBefore(all[i])) i,
    ];
  }

  void _pickBoarding(int i) {
    setState(() {
      _draft.boardingIndex = i;
      _draft.quote = null; // fare depends on the stops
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
      title: context.l10n.boardingDropping,
      subtitle: context.l10n.boardingDroppingSubtitle,
      headerHeight: 190,
      bottomBar: Container(
        color: AppColors.surface,
        padding: EdgeInsets.fromLTRB(
          16,
          10,
          16,
          12 + MediaQuery.of(context).padding.bottom,
        ),
        child: GradientButton(
          label: noSeats
              ? context.l10n.selectSeats
              : context.l10n.continueToPassengerDetails,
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
                  label: context.l10n.seats,
                  value: seatsText,
                ),
                InfoItem(
                  icon: Icons.people_outline,
                  label: context.l10n.passengers,
                  value: context.l10n.adultsCount(_draft.seats.length),
                ),
                InfoItem(
                  icon: Icons.confirmation_number_outlined,
                  label: context.l10n.totalFare,
                  value: money(_draft.total),
                  valueColor: AppColors.orange,
                  valueSize: 18,
                ),
              ]),
            ],
          ),
        ),
        SectionCard(
          title: context.l10n.selectBoardingPoint,
          icon: Icons.location_on,
          iconColor: AppColors.green,
          padding: const EdgeInsets.all(10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: EdgeInsets.fromLTRB(6, 0, 6, 8),
                child: Text(
                  context.l10n.whereBoard,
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
                        child: Text(context.l10n.retry),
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
          title: context.l10n.selectDroppingPoint,
          icon: Icons.location_on,
          iconColor: AppColors.red,
          padding: const EdgeInsets.all(10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: EdgeInsets.fromLTRB(6, 0, 6, 8),
                child: Text(
                  context.l10n.whereGetDown,
                  style: TextStyle(fontSize: 13, color: AppColors.textGrey),
                ),
              ),
              if (!_loading && _error == null)
                ...dropChoices.map((i) {
                  final p = _dropping[i];
                  final sel = _draft.droppingIndex == i;
                  final f = _draft.pairFare(_draft.boardingPoint, p);
                  return _stopTile(
                    p: p,
                    selected: sel,
                    dropping: true,
                    fare: f == null ? null : _seatFareText(f),
                    onTap: () => setState(() {
                      _draft.droppingIndex = i;
                      _draft.quote = null; // fare depends on the stops
                    }),
                  );
                }),
            ],
          ),
        ),
      ],
    );
  }

  /// "₹40" or "₹40 / ₹60" (seat / sleeper) for one seat of this stop pair.
  String _seatFareText(({int seat, int? sleeper}) f) =>
      f.sleeper == null || f.sleeper == f.seat
      ? rupee(f.seat)
      : '${rupee(f.seat)} / ${rupee(f.sleeper!)}';

  Widget _stopTile({
    required StopPoint p,
    required bool selected,
    required VoidCallback onTap,
    bool dropping = false,
    String? fare,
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
                    p.landmark.isNotEmpty
                        ? '${p.landmark}${p.address.isNotEmpty ? ', ${p.address}' : ''}'
                        : p.address,
                    style: TextStyle(fontSize: 12.5, color: AppColors.textGrey),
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
                    context.l10n.plusNDay('${p.dayOffset}'),
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppColors.orange,
                    ),
                  ),
                // Bus halts here: show when it comes in and when it leaves.
                if (p.arriveTime.isNotEmpty &&
                    !dropping &&
                    p.arriveTime != p.time)
                  Text(
                    context.l10n.arrivesLeaves(p.arriveTime, p.time),
                    style: TextStyle(fontSize: 11, color: AppColors.textGrey),
                  ),
                if (fare != null)
                  Text(
                    fare,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: AppColors.green,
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
