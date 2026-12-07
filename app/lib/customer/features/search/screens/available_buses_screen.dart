import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import 'filter_sheet.dart';

class AvailableBusesScreen extends StatefulWidget {
  const AvailableBusesScreen({super.key});

  @override
  State<AvailableBusesScreen> createState() => _AvailableBusesScreenState();
}

class _AvailableBusesScreenState extends State<AvailableBusesScreen> {
  final _draft = BookingDraft.instance;
  BusFilterOptions _filter = const BusFilterOptions();

  List<Bus> get _filteredBuses {
    var list = DummyData.buses.where((b) {
      if (_filter.acOnly && !b.isAc) return false;
      if (_filter.nonAcOnly && b.isAc) return false;
      if (_filter.sleeperOnly && !b.isSleeper) return false;
      if (b.price < _filter.minPrice || b.price > _filter.maxPrice) return false;
      if (b.rating < _filter.minRating) return false;
      return true;
    }).toList();

    switch (_filter.sortBy) {
      case 'Price: Low to High':
        list.sort((a, b) => a.price.compareTo(b.price));
        break;
      case 'Price: High to Low':
        list.sort((a, b) => b.price.compareTo(a.price));
        break;
      case 'Ratings: High to Low':
        list.sort((a, b) => b.rating.compareTo(a.rating));
        break;
    }
    return list;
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
    _draft.bus = bus;
    Navigator.pushNamed(context, route);
  }

  @override
  Widget build(BuildContext context) {
    final buses = _filteredBuses;
    return HeaderScaffold(
      title: 'Available Buses',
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
                'Sat, 06 Dec 2025   |   ${_draft.passengerCount} Passenger${_draft.passengerCount > 1 ? 's' : ''}',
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
              _chip(
                'Sort ↑↓',
                false,
                onTap: _openFilterSheet,
              ),
              _chip(
                'Filters',
                _filter.hasActive,
                icon: Icons.filter_list,
                dot: true,
                onTap: _openFilterSheet,
              ),
              _chip(
                'AC',
                _filter.acOnly,
                icon: Icons.ac_unit,
                onTap: () => setState(() => _filter = _filter.copyWith(
                    acOnly: !_filter.acOnly, nonAcOnly: false)),
              ),
              _chip(
                'Non-AC',
                _filter.nonAcOnly,
                icon: Icons.air,
                onTap: () => setState(() => _filter = _filter.copyWith(
                    nonAcOnly: !_filter.nonAcOnly, acOnly: false)),
              ),
              _chip(
                'Sleeper',
                _filter.sleeperOnly,
                icon: Icons.bed_outlined,
                onTap: () => setState(() => _filter =
                    _filter.copyWith(sleeperOnly: !_filter.sleeperOnly)),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: Text('${buses.length} Buses Found',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                      fontSize: 16, fontWeight: FontWeight.w800)),
            ),
            const SizedBox(width: 8),
            GestureDetector(
              onTap: _openFilterSheet,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(_filter.sortBy,
                      style: const TextStyle(
                          fontSize: 13.5, fontWeight: FontWeight.w600)),
                  const Icon(Icons.keyboard_arrow_down, size: 20),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (buses.isEmpty)
          AppCard(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                const Icon(Icons.directions_bus_outlined,
                    size: 48, color: AppColors.textGrey),
                const SizedBox(height: 8),
                const Text('No buses match these filters',
                    style:
                        TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                const SizedBox(height: 10),
                OutlineBtn(
                  label: 'Clear Filters',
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

  Widget _chip(String label, bool active,
      {IconData? icon, bool dot = false, required VoidCallback onTap}) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(22),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
          decoration: BoxDecoration(
            color: active ? AppColors.tint : Colors.white,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(
                color: active ? AppColors.primary : AppColors.border),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 16, color: AppColors.primary),
                const SizedBox(width: 5),
              ],
              Text(label,
                  style: const TextStyle(
                      fontWeight: FontWeight.w700, fontSize: 13)),
              if (dot) ...[
                const SizedBox(width: 5),
                Container(
                  width: 7,
                  height: 7,
                  decoration: const BoxDecoration(
                      color: AppColors.orange, shape: BoxShape.circle),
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
                  Container(
                    width: 96,
                    height: 62,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [b.color, b.color.withValues(alpha: 0.7)],
                      ),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.directions_bus_filled_rounded,
                        color: Colors.white, size: 40),
                  ),
                  if (b.popular)
                    Positioned(
                      left: 4,
                      top: 4,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.orange,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text('Popular',
                            style: TextStyle(
                                color: Colors.white,
                                fontSize: 10,
                                fontWeight: FontWeight.w800)),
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
                          child: Text(b.operator,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontSize: 16.5, fontWeight: FontWeight.w800)),
                        ),
                        RatingChip(rating: b.rating, count: b.ratingCount),
                      ],
                    ),
                    Text(b.type,
                        style: const TextStyle(
                            fontSize: 12.5, color: AppColors.textGrey)),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 5,
                      runSpacing: 4,
                      children: b.amenities
                          .map((a) => Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: AppColors.background,
                                  borderRadius: BorderRadius.circular(6),
                                  border: Border.all(color: AppColors.border),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(amenityIcon(a),
                                        size: 12, color: AppColors.primaryDark),
                                    const SizedBox(width: 3),
                                    Text(a,
                                        style: const TextStyle(
                                            fontSize: 10.5,
                                            fontWeight: FontWeight.w600)),
                                  ],
                                ),
                              ))
                          .toList(),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(flex: 7, child: TimeRow.bus(b, timeSize: 17)),
              const SizedBox(width: 10),
              Expanded(
                flex: 4,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(rupee(b.price),
                        style: const TextStyle(
                            fontSize: 20, fontWeight: FontWeight.w900)),
                    const Text('per seat',
                        style: TextStyle(
                            fontSize: 11.5, color: AppColors.textGrey)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              const Icon(Icons.event_seat_outlined,
                  color: AppColors.green, size: 18),
              const SizedBox(width: 5),
              Expanded(
                child: Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text('${b.seatsLeft} Seats Available',
                        style: const TextStyle(
                            color: AppColors.green,
                            fontWeight: FontWeight.w700,
                            fontSize: 12.5)),
                    if (b.fillingFast)
                      const Pill('🔥 Filling Fast',
                          color: AppColors.red,
                          bg: AppColors.redLight,
                          fontSize: 11),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              SizedBox(
                width: 126,
                child: GradientButton(
                  label: 'Select Seats',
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
