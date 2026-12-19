import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/network/catalog_api.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import 'filter_sheet.dart';
import '../../../../l10n/l10n.dart';

class AvailableBusesScreen extends StatefulWidget {
  const AvailableBusesScreen({super.key});

  @override
  State<AvailableBusesScreen> createState() => _AvailableBusesScreenState();
}

class _AvailableBusesScreenState extends State<AvailableBusesScreen> {
  final _draft = BookingDraft.instance;
  BusFilterOptions _filter = const BusFilterOptions();
  List<Bus>? _buses;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  DateTime? _nextDate; // a date with buses, when this one has none

  Future<void> _load() async {
    setState(() {
      _nextDate = null;
      _buses = null;
      _error = null;
    });
    try {
      final res = await CatalogApi.instance.searchTrips(
        _draft.from,
        _draft.to,
        _draft.date,
      );
      if (mounted) {
        setState(() {
          _buses = res.buses;
          _nextDate = res.nextDate;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(
          () => _error = e is ApiException
              ? e.message
              : context.l10n.errLoadBuses,
        );
      }
    }
  }

  // Filter-sheet names -> amenity names the buses carry.
  static const _amenityNames = {
    'Charging': 'Charging Port',
    'TV': 'TV / Entertainment',
  };

  static int _minutes(String time12) {
    final m = RegExp(r'^(\d{1,2}):(\d{2}) (AM|PM)$').firstMatch(time12);
    if (m == null) return 0;
    final h = int.parse(m.group(1)!) % 12 + (m.group(3) == 'PM' ? 12 : 0);
    return h * 60 + int.parse(m.group(2)!);
  }

  bool _inSlot(Bus b) {
    if (_filter.depSlots.isEmpty) return true;
    final h = _minutes(b.depTime) ~/ 60;
    return _filter.depSlots.any(
      (slot) => switch (slot) {
        'Before 6 AM' => h < 6,
        '6 AM - 12 PM' => h >= 6 && h < 12,
        '12 PM - 6 PM' => h >= 12 && h < 18,
        _ => h >= 18,
      },
    );
  }

  List<Bus> get _filteredBuses {
    var list = (_buses ?? const <Bus>[]).where((b) {
      if (_filter.acOnly && !b.isAc) return false;
      if (_filter.nonAcOnly && b.isAc) return false;
      if (_filter.sleeperOnly && !b.isSleeper) return false;
      if (_filter.seaterOnly && b.isSleeper) return false;
      // The slider's top end (₹2000) means "and above".
      if (_filter.minPrice > 300 && b.price < _filter.minPrice) return false;
      if (_filter.maxPrice < BusFilterOptions.priceCap &&
          b.price > _filter.maxPrice) {
        return false;
      }
      if (_filter.minRating > 0 &&
          (!b.hasRating || b.rating < _filter.minRating)) {
        return false;
      }
      for (final a in _filter.amenities) {
        if (!b.amenities.contains(_amenityNames[a] ?? a)) return false;
      }
      return _inSlot(b);
    }).toList();

    switch (_filter.sortBy) {
      case 'Price: Low to High':
        list.sort((a, b) => a.price.compareTo(b.price));
        break;
      case 'Price: High to Low':
        list.sort((a, b) => b.price.compareTo(a.price));
        break;
      case 'Departure: Early':
        list.sort((a, b) => _minutes(a.depTime).compareTo(_minutes(b.depTime)));
        break;
      case 'Ratings: High to Low':
        list.sort((a, b) => b.rating.compareTo(a.rating));
        break;
    }
    return list;
  }

  String _fmtDate(DateTime d) {
    return prettyDate(apiDate(d));
  }

  Future<void> _openFilterSheet() async {
    final res = await showModalBottomSheet<BusFilterOptions>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => FilterSheet(initial: _filter),
    );
    if (res != null) setState(() => _filter = res);
  }

  void _openBus(Bus bus, String route) {
    _draft.selectBus(bus);
    Navigator.pushNamed(context, route);
  }

  @override
  Widget build(BuildContext context) {
    final buses = _filteredBuses;
    return HeaderScaffold(
      title: context.l10n.availableBuses,
      subtitle: '${_draft.from}  →  ${_draft.to}',
      headerHeight: 210,
      headerExtra: Padding(
        padding: const EdgeInsets.only(top: 6),
        child: Row(
          children: [
            const Icon(Icons.calendar_today, color: Colors.white70, size: 15),
            const SizedBox(width: 6),
            Expanded(
              child: Text(
                '${_fmtDate(_draft.date)}   |   ${context.l10n.passengersCount(_draft.passengerCount)}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(color: Colors.white, fontSize: 13),
              ),
            ),
          ],
        ),
      ),
      children: [
        // Horizontal chips
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _chip(context.l10n.sortChip, false, onTap: _openFilterSheet),
              _chip(
                context.l10n.filters,
                _filter.hasActive,
                icon: Icons.filter_list,
                dot: true,
                onTap: _openFilterSheet,
              ),
              _chip(
                'AC',
                _filter.acOnly,
                icon: Icons.ac_unit,
                onTap: () => setState(
                  () => _filter = _filter.copyWith(
                    acOnly: !_filter.acOnly,
                    nonAcOnly: false,
                  ),
                ),
              ),
              _chip(
                'Non-AC',
                _filter.nonAcOnly,
                icon: Icons.air,
                onTap: () => setState(
                  () => _filter = _filter.copyWith(
                    nonAcOnly: !_filter.nonAcOnly,
                    acOnly: false,
                  ),
                ),
              ),
              _chip(
                'Sleeper',
                _filter.sleeperOnly,
                icon: Icons.bed_outlined,
                onTap: () => setState(
                  () => _filter = _filter.copyWith(
                    sleeperOnly: !_filter.sleeperOnly,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: Text(
                _buses == null
                    ? (_error == null
                          ? context.l10n.searchingBuses
                          : context.l10n.searchFailed)
                    : context.l10n.busesFound(buses.length),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
            const SizedBox(width: 8),
            GestureDetector(
              onTap: _openFilterSheet,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    filterLabel(context, _filter.sortBy),
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const Icon(Icons.keyboard_arrow_down, size: 20),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (_buses == null && _error == null)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error != null)
          _message(
            Icons.wifi_off_rounded,
            _error!,
            context.l10n.tryAgainCaps,
            _load,
          )
        else if (_buses!.isEmpty && _nextDate != null)
          // One tap to the next day a bus runs.
          _message(
            Icons.directions_bus_outlined,
            context.l10n.noBusesOn(
              _draft.from,
              _draft.to,
              _fmtDate(_draft.date),
            ),
            context.l10n.nextAvailableOn(_fmtDate(_nextDate!)),
            () {
              _draft.date = _nextDate!;
              _load();
            },
            sub: context.l10n.noBusTryDate(_fmtDate(_nextDate!)),
          )
        else if (_buses!.isEmpty)
          _message(
            Icons.directions_bus_outlined,
            context.l10n.noBusesOn(
              _draft.from,
              _draft.to,
              _fmtDate(_draft.date),
            ),
            context.l10n.changeDate,
            () => Navigator.pop(context),
            sub: context.l10n.tryAnotherDate,
          )
        else if (buses.isEmpty)
          AppCard(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                Icon(
                  Icons.directions_bus_outlined,
                  size: 48,
                  color: AppColors.textGrey,
                ),
                const SizedBox(height: 8),
                Text(
                  context.l10n.noBusesMatch,
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 10),
                OutlineBtn(
                  label: context.l10n.clearFilters,
                  onTap: () =>
                      setState(() => _filter = const BusFilterOptions()),
                ),
              ],
            ),
          )
        else
          ...buses.map(_busCard),
      ],
    );
  }

  Widget _message(
    IconData icon,
    String title,
    String action,
    VoidCallback onTap, {
    String? sub,
  }) {
    return AppCard(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: [
          Icon(icon, size: 48, color: AppColors.textGrey),
          const SizedBox(height: 8),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
          if (sub != null) ...[
            const SizedBox(height: 4),
            Text(
              sub,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: AppColors.textGrey),
            ),
          ],
          const SizedBox(height: 10),
          OutlineBtn(label: action, onTap: onTap),
        ],
      ),
    );
  }

  Widget _chip(
    String label,
    bool active, {
    IconData? icon,
    bool dot = false,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(22),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
          decoration: BoxDecoration(
            color: active ? AppColors.tint : AppColors.surface,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(
              color: active ? AppColors.primary : AppColors.border,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 16, color: AppColors.primary),
                const SizedBox(width: 5),
              ],
              Text(
                filterLabel(context, label),
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 13,
                ),
              ),
              if (dot) ...[
                const SizedBox(width: 5),
                Container(
                  width: 7,
                  height: 7,
                  decoration: const BoxDecoration(
                    color: AppColors.orange,
                    shape: BoxShape.circle,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _busCard(Bus b) {
    return AppCard(
      onTap: () => _openBus(b, '/bus-details'),
      padding: const EdgeInsets.all(13),
      child: Column(
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Bus photo thumbnail
              Stack(
                children: [
                  BusPhoto(bus: b, width: 96, height: 62),
                  if (b.popular)
                    Positioned(
                      left: 4,
                      top: 4,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.orange,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          context.l10n.popular,
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            b.operator,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 16.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        b.hasRating
                            ? RatingChip(rating: b.rating, count: b.ratingCount)
                            : const NewBusChip(),
                      ],
                    ),
                    Text(
                      b.busName.isEmpty ? b.type : '${b.type} • ${b.busName}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textGrey,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 5,
                      runSpacing: 4,
                      children: b.amenities
                          .take(4)
                          .map(
                            (a) => Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 6,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: AppColors.background,
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: AppColors.border),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    amenityIcon(a),
                                    size: 12,
                                    color: AppColors.primaryDark,
                                  ),
                                  const SizedBox(width: 3),
                                  Text(
                                    a,
                                    style: const TextStyle(
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          )
                          .toList(),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          TimeRow.bus(b, timeSize: 17),
          const SizedBox(height: 10),
          Divider(height: 1, color: AppColors.border),
          const SizedBox(height: 10),
          Row(
            children: [
              // Price, then seats left, then the button.
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    rupee(b.price),
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w900,
                      height: 1.1,
                    ),
                  ),
                  Text(
                    context.l10n.perSeat,
                    style: TextStyle(fontSize: 11, color: AppColors.textGrey),
                  ),
                  if (b.sleeperPrice != null)
                    Text(
                      context.l10n.sleeperFare(rupee(b.sleeperPrice!)),
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                ],
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(
                          Icons.event_seat_outlined,
                          color: AppColors.green,
                          size: 15,
                        ),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            context.l10n.seatsAvailable(b.seatsLeft),
                            maxLines: 2,
                            style: const TextStyle(
                              color: AppColors.green,
                              fontWeight: FontWeight.w700,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (b.fillingFast) ...[
                      const SizedBox(height: 3),
                      Pill(
                        context.l10n.fillingFast,
                        color: AppColors.red,
                        bg: AppColors.redLight,
                        fontSize: 10.5,
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 6),
              SizedBox(
                width: 126,
                child: GradientButton(
                  label: context.l10n.selectSeats,
                  trailingIcon: Icons.arrow_forward,
                  height: 36,
                  fontSize: 12.5,
                  onTap: () => _openBus(b, '/seats'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
