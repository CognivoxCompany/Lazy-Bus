import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../l10n/l10n.dart';

/// Filter, sort and section names are kept in English as ids (the bus list
/// matches on them); this gives the name shown in the app's language.
String filterLabel(BuildContext context, String id) {
  final t = context.l10n;
  return switch (id) {
    'All Filters' => t.filterAll,
    'Sort By' => t.filterSortBy,
    'Bus Type' => t.filterBusType,
    'Seat Type' => t.filterSeatType,
    'Amenities' => t.amenities,
    'Price Range' => t.filterPriceRange,
    'Price Range (Per Seat)' => t.filterPriceRangePerSeat,
    'Ratings' => t.filterRatings,
    'Departure Time' => t.filterDepartureTime,
    'Bus & Seat Type' => t.filterBusSeatType,
    'Price: Low to High' => t.sortPriceLowHigh,
    'Price: High to Low' => t.sortPriceHighLow,
    'Departure: Early' => t.sortDepartureEarly,
    'Ratings: High to Low' => t.sortRatingsHighLow,
    'AC' => t.busAc,
    'Non-AC' => t.busNonAc,
    'Sleeper' => t.busSleeper,
    'Seater' => t.busSeater,
    'Wi-Fi' => t.amenityWifi,
    'Charging' => t.amenityCharging,
    'TV' => t.amenityTv,
    'Water Bottle' => t.amenityWaterBottle,
    'Blanket' => t.amenityBlanket,
    'Before 6 AM' => t.slotBefore6am,
    '6 AM - 12 PM' => t.slot6amTo12pm,
    '12 PM - 6 PM' => t.slot12pmTo6pm,
    'After 6 PM' => t.slotAfter6pm,
    _ => id,
  };
}

class BusFilterOptions {
  final String sortBy;
  final bool acOnly;
  final bool nonAcOnly;
  final bool sleeperOnly;
  final bool seaterOnly;
  final double minPrice;
  final double maxPrice;
  final double minRating;
  final Set<String> amenities;
  final Set<String> depSlots;

  /// Top of the price slider; at this value there is no upper limit.
  static const double priceCap = 2000;

  const BusFilterOptions({
    this.sortBy = 'Price: Low to High',
    this.acOnly = false,
    this.nonAcOnly = false,
    this.sleeperOnly = false,
    this.seaterOnly = false,
    this.minPrice = 300,
    this.maxPrice = 2000,
    this.minRating = 0,
    this.amenities = const {},
    this.depSlots = const {},
  });

  bool get hasActive =>
      acOnly ||
      nonAcOnly ||
      sleeperOnly ||
      seaterOnly ||
      minPrice > 300 ||
      maxPrice < 2000 ||
      minRating > 0 ||
      amenities.isNotEmpty ||
      depSlots.isNotEmpty;

  BusFilterOptions copyWith({
    String? sortBy,
    bool? acOnly,
    bool? nonAcOnly,
    bool? sleeperOnly,
    bool? seaterOnly,
    double? minPrice,
    double? maxPrice,
    double? minRating,
    Set<String>? amenities,
    Set<String>? depSlots,
  }) {
    return BusFilterOptions(
      sortBy: sortBy ?? this.sortBy,
      acOnly: acOnly ?? this.acOnly,
      nonAcOnly: nonAcOnly ?? this.nonAcOnly,
      sleeperOnly: sleeperOnly ?? this.sleeperOnly,
      seaterOnly: seaterOnly ?? this.seaterOnly,
      minPrice: minPrice ?? this.minPrice,
      maxPrice: maxPrice ?? this.maxPrice,
      minRating: minRating ?? this.minRating,
      amenities: amenities ?? this.amenities,
      depSlots: depSlots ?? this.depSlots,
    );
  }
}

class FilterSheet extends StatefulWidget {
  final BusFilterOptions initial;
  const FilterSheet({super.key, required this.initial});

  @override
  State<FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<FilterSheet> {
  late BusFilterOptions _f;
  int _section = 0;

  final _sections = const [
    (Icons.tune, 'All Filters'),
    (Icons.swap_vert, 'Sort By'),
    (Icons.directions_bus_outlined, 'Bus Type'),
    (Icons.event_seat_outlined, 'Seat Type'),
    (Icons.ac_unit, 'Amenities'),
    (Icons.local_offer_outlined, 'Price Range'),
    (Icons.star_outline, 'Ratings'),
    (Icons.access_time, 'Departure Time'),
  ];

  @override
  void initState() {
    super.initState();
    _f = widget.initial;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.82,
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        children: [
          const SizedBox(height: 10),
          Container(
            width: 44,
            height: 4,
            decoration: BoxDecoration(
              color: AppColors.border,
              borderRadius: BorderRadius.circular(4),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 12, 10),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: AppColors.tint,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.filter_list,
                    color: AppColors.primary,
                    size: 24,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        context.l10n.filtersSort,
                        style: TextStyle(
                          fontSize: 19,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        context.l10n.filtersSubtitle,
                        style: TextStyle(
                          fontSize: 12.5,
                          color: AppColors.textGrey,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close),
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          Expanded(
            child: Row(
              // Options start at the top, whatever the section.
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Left rail
                Container(
                  width: 126,
                  color: AppColors.background,
                  child: ListView.builder(
                    itemCount: _sections.length,
                    itemBuilder: (_, i) {
                      final active = _section == i;
                      final item = _sections[i];
                      return InkWell(
                        onTap: () => setState(() => _section = i),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 14,
                          ),
                          decoration: BoxDecoration(
                            color: active
                                ? AppColors.orangeLight
                                : Colors.transparent,
                            border: Border(
                              left: BorderSide(
                                color: active
                                    ? AppColors.orange
                                    : Colors.transparent,
                                width: 3.5,
                              ),
                            ),
                          ),
                          child: Row(
                            children: [
                              Icon(
                                item.$1,
                                size: 18,
                                color: active
                                    ? AppColors.orange
                                    : AppColors.textDark,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  filterLabel(context, item.$2),
                                  maxLines: 2,
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: active
                                        ? FontWeight.w800
                                        : FontWeight.w600,
                                    color: active
                                        ? AppColors.orange
                                        : AppColors.textDark,
                                  ),
                                ),
                              ),
                              if (_sectionActive(i))
                                Container(
                                  width: 7,
                                  height: 7,
                                  decoration: const BoxDecoration(
                                    color: AppColors.orange,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
                // Right options
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (_section == 0 || _section == 1) ...[
                          _head('Sort By'),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children:
                                [
                                  'Price: Low to High',
                                  'Price: High to Low',
                                  'Departure: Early',
                                  'Ratings: High to Low',
                                ].map((s) {
                                  final sel = _f.sortBy == s;
                                  return Padding(
                                    padding: const EdgeInsets.only(bottom: 8),
                                    child: InkWell(
                                      onTap: () => setState(
                                        () => _f = _f.copyWith(sortBy: s),
                                      ),
                                      borderRadius: BorderRadius.circular(12),
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 12,
                                          vertical: 11,
                                        ),
                                        decoration: BoxDecoration(
                                          color: sel
                                              ? AppColors.orangeLight
                                              : AppColors.surface,
                                          borderRadius: BorderRadius.circular(
                                            12,
                                          ),
                                          border: Border.all(
                                            color: sel
                                                ? AppColors.orange
                                                : AppColors.border,
                                          ),
                                        ),
                                        child: Row(
                                          children: [
                                            RadioDot(selected: sel),
                                            const SizedBox(width: 10),
                                            Expanded(
                                              child: Text(
                                                filterLabel(context, s),
                                                style: TextStyle(
                                                  fontSize: 13,
                                                  fontWeight: sel
                                                      ? FontWeight.w800
                                                      : FontWeight.w600,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  );
                                }).toList(),
                          ),
                          const SizedBox(height: 16),
                        ],
                        if (_section == 0 ||
                            _section == 2 ||
                            _section == 3) ...[
                          _head('Bus & Seat Type'),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              _check(
                                'AC',
                                _f.acOnly,
                                (v) => _f = _f.copyWith(acOnly: v),
                              ),
                              _check(
                                'Non-AC',
                                _f.nonAcOnly,
                                (v) => _f = _f.copyWith(nonAcOnly: v),
                              ),
                              _check(
                                'Sleeper',
                                _f.sleeperOnly,
                                (v) => _f = _f.copyWith(sleeperOnly: v),
                              ),
                              _check(
                                'Seater',
                                _f.seaterOnly,
                                (v) => _f = _f.copyWith(seaterOnly: v),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                        ],
                        if (_section == 0 || _section == 5) ...[
                          _head('Price Range (Per Seat)'),
                          RangeSlider(
                            values: RangeValues(_f.minPrice, _f.maxPrice),
                            min: 300,
                            max: 2000,
                            divisions: 17,
                            activeColor: AppColors.orange,
                            onChanged: (r) => setState(
                              () => _f = _f.copyWith(
                                minPrice: r.start,
                                maxPrice: r.end,
                              ),
                            ),
                          ),
                          Center(
                            child: Text(
                              '₹${_f.minPrice.toInt()} – ₹${_f.maxPrice.toInt()}${_f.maxPrice >= BusFilterOptions.priceCap ? '+' : ''}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          const SizedBox(height: 16),
                        ],
                        if (_section == 0 || _section == 6) ...[
                          _head('Ratings'),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [4.5, 4.0, 3.5].map((r) {
                              final sel = _f.minRating == r;
                              return _check(
                                '$r+',
                                sel,
                                (_) => _f = _f.copyWith(minRating: sel ? 0 : r),
                                icon: Icons.star_rounded,
                                iconColor: AppColors.star,
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 16),
                        ],
                        if (_section == 0 || _section == 4) ...[
                          _head('Amenities'),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children:
                                [
                                  'Wi-Fi',
                                  'Charging',
                                  'TV',
                                  'Water Bottle',
                                  'Blanket',
                                ].map((a) {
                                  final sel = _f.amenities.contains(a);
                                  return _check(a, sel, (v) {
                                    final s = {..._f.amenities};
                                    v ? s.add(a) : s.remove(a);
                                    _f = _f.copyWith(amenities: s);
                                  });
                                }).toList(),
                          ),
                          const SizedBox(height: 16),
                        ],
                        if (_section == 0 || _section == 7) ...[
                          _head('Departure Time'),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children:
                                [
                                  'Before 6 AM',
                                  '6 AM - 12 PM',
                                  '12 PM - 6 PM',
                                  'After 6 PM',
                                ].map((t) {
                                  final sel = _f.depSlots.contains(t);
                                  return _check(t, sel, (v) {
                                    final s = {..._f.depSlots};
                                    v ? s.add(t) : s.remove(t);
                                    _f = _f.copyWith(depSlots: s);
                                  });
                                }).toList(),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          Container(
            padding: EdgeInsets.fromLTRB(
              14,
              10,
              14,
              12 + MediaQuery.of(context).padding.bottom,
            ),
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: AppColors.border)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: OutlineBtn(
                    label: context.l10n.clearAll,
                    color: AppColors.primaryDark,
                    height: 48,
                    onTap: () => setState(() => _f = const BusFilterOptions()),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  flex: 2,
                  child: GradientButton(
                    label: context.l10n.applyFilters,
                    height: 48,
                    fontSize: 15.5,
                    onTap: () => Navigator.pop(context, _f),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _head(String text) => Padding(
    padding: const EdgeInsets.only(bottom: 10, top: 2),
    child: Text(
      filterLabel(context, text),
      style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
    ),
  );

  /// Whether a rail section has something chosen (shows a dot).
  bool _sectionActive(int i) => switch (i) {
    2 => _f.acOnly || _f.nonAcOnly,
    3 => _f.sleeperOnly || _f.seaterOnly,
    4 => _f.amenities.isNotEmpty,
    5 => _f.minPrice > 300 || _f.maxPrice < 2000,
    6 => _f.minRating > 0,
    7 => _f.depSlots.isNotEmpty,
    _ => false,
  };

  /// Selectable chip (tick when chosen), same look for every filter.
  Widget _check(
    String label,
    bool val,
    Function(bool) onChanged, {
    IconData? icon,
    Color? iconColor,
  }) {
    return InkWell(
      onTap: () => setState(() => onChanged(!val)),
      borderRadius: BorderRadius.circular(20),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          color: val ? AppColors.orangeLight : AppColors.surface,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: val ? AppColors.orange : AppColors.border),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (val) ...[
              const Icon(
                Icons.check_rounded,
                size: 15,
                color: AppColors.orange,
              ),
              const SizedBox(width: 4),
            ],
            if (icon != null) ...[
              Icon(icon, size: 15, color: iconColor),
              const SizedBox(width: 3),
            ],
            Text(
              filterLabel(context, label),
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: val ? FontWeight.w800 : FontWeight.w600,
                color: val ? AppColors.orange : AppColors.textDark,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
