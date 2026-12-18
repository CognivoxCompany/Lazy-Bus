import 'package:flutter/material.dart';

import '../../../../core/network/api_client.dart';
import '../../../../core/network/catalog_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class BusDetailsScreen extends StatefulWidget {
  const BusDetailsScreen({super.key});

  @override
  State<BusDetailsScreen> createState() => _BusDetailsScreenState();
}

class _BusDetailsScreenState extends State<BusDetailsScreen> {
  final _draft = BookingDraft.instance;
  TripDetails? _details;
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final bus = _draft.bus;
    if (bus == null || bus.scheduleId.isEmpty) return; // dummy bus (tests)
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
      if (mounted) setState(() => _details = d);
    } catch (e) {
      if (mounted) {
        setState(
          () => _error = e is ApiException
              ? e.message
              : context.l10n.errLoadBusDetails,
        );
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final live = bus.scheduleId.isNotEmpty;
    final amenities = live
        ? bus.amenities
        : const [
            'AC',
            'Sleeper',
            'Wi-Fi',
            'Charging',
            'TV',
            'Water',
            'Blanket',
            'More',
          ];
    final board = _draft.boardingStop ?? DummyData.boardingPoints.first;
    final drop = _draft.droppingStop ?? DummyData.droppingPoints.first;

    return HeaderScaffold(
      title: context.l10n.busDetails,
      headerHeight: 170,
      bottomBar: BottomPriceBar(
        amount: rupee(bus.price),
        label: bus.sleeperPrice == null
            ? context.l10n.perSeat
            : '${context.l10n.perSeat} • ${context.l10n.sleeperFare(rupee(bus.sleeperPrice!))}',
        middle: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.event_seat_outlined,
              color: AppColors.green,
              size: 18,
            ),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                context.l10n.seatsAvailable(bus.seatsLeft),
                style: const TextStyle(
                  color: AppColors.green,
                  fontWeight: FontWeight.w700,
                  fontSize: 12,
                ),
              ),
            ),
          ],
        ),
        buttonText: context.l10n.selectSeat,
        onTap: () => Navigator.pushNamed(context, '/seats'),
      ),
      children: [
        AppCard(
          child: Column(
            children: [
              OperatorHeader.bus(
                bus,
                badge: !live || bus.popular
                    ? Pill(
                        context.l10n.popularCrown,
                        color: AppColors.textDark,
                        bg: AppColors.orangeLight,
                        fontSize: 12,
                      )
                    : (bus.busName.isNotEmpty
                          ? Pill(
                              bus.busName,
                              color: AppColors.primaryDark,
                              bg: AppColors.tint,
                              fontSize: 12,
                            )
                          : null),
              ),
              const SizedBox(height: 14),
              TimeRow.bus(bus),
            ],
          ),
        ),
        if (_error != null)
          AppCard(
            child: Row(
              children: [
                const Icon(Icons.wifi_off_rounded, color: AppColors.red),
                const SizedBox(width: 10),
                Expanded(child: Text(_error!)),
                TextButton(onPressed: _load, child: Text(context.l10n.retry)),
              ],
            ),
          ),
        if (live && bus.imageUrl.isNotEmpty) ...[
          BusPhoto(bus: bus, width: double.infinity, height: 180, radius: 16),
          const SizedBox(height: 10),
        ],
        if (live && bus.description.isNotEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 0, 4, 4),
            child: Text(
              bus.description,
              style: TextStyle(
                fontSize: 13.5,
                color: AppColors.textGrey,
                height: 1.4,
              ),
            ),
          ),
        if (amenities.isNotEmpty) ...[
          SectionTitle(context.l10n.amenities),
          GridView.count(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisCount: 4,
            childAspectRatio: 0.92,
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            children: amenities.map((a) {
              return Container(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.border),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: AppColors.tint,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(
                        amenityIcon(a),
                        color: AppColors.primary,
                        size: 22,
                      ),
                    ),
                    const SizedBox(height: 6),
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        a,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }).toList(),
          ),
        ],
        if (!live) ...[
          const SizedBox(height: 14),
          SizedBox(
            height: 86,
            child: Row(
              children: [
                _galleryCard(
                  context.l10n.exteriorView,
                  AppColors.primary,
                  Icons.directions_bus_filled_rounded,
                ),
                const SizedBox(width: 8),
                _galleryCard(
                  context.l10n.lowerBerth,
                  AppColors.purple,
                  Icons.bed_rounded,
                ),
                const SizedBox(width: 8),
                _galleryCard(
                  context.l10n.morePhotos,
                  AppColors.primaryDark,
                  Icons.photo_library_outlined,
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 14),
        SectionCard(
          title: context.l10n.boardingDroppingPoints,
          icon: Icons.location_on_outlined,
          trailing: const Icon(Icons.chevron_right),
          child: _loading && !bus.hasPoints
              ? const Padding(
                  padding: EdgeInsets.all(12),
                  child: Center(child: CircularProgressIndicator()),
                )
              : InkWell(
                  onTap: () => Navigator.pushNamed(context, '/boarding'),
                  child: Column(
                    children: [
                      _stopPreview(
                        AppColors.green,
                        context.l10n.boardingAt(board.name),
                        board.address,
                        board.timeLabel,
                      ),
                      const Divider(height: 16),
                      _stopPreview(
                        AppColors.red,
                        context.l10n.droppingAt(drop.name),
                        drop.address,
                        live
                            ? drop.timeLabel
                            : context.l10n.plusDays(drop.time, '1'),
                      ),
                      if (live && bus.hasPoints) ...[
                        const SizedBox(height: 8),
                        Align(
                          alignment: Alignment.centerLeft,
                          child: Text(
                            context.l10n.pointsTapToChange(
                              '${bus.boardingPoints.length}',
                              '${bus.droppingPoints.length}',
                            ),
                            style: TextStyle(
                              fontSize: 11.5,
                              color: AppColors.textGrey,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
        ),
        if (live)
          AppCard(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                const Icon(
                  Icons.info_outline,
                  color: AppColors.primary,
                  size: 20,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    context.l10n.cancellationPolicyLine(
                      '${bus.cancellationCutoffHours}',
                      '${bus.maxSeatsPerBooking}',
                    ),
                    style: const TextStyle(fontSize: 12.5),
                  ),
                ),
              ],
            ),
          ),
        _ratingsCard(bus, live),
      ],
    );
  }

  Widget _ratingsCard(Bus bus, bool live) {
    final d = _details;
    // Dummy bus keeps the old sample numbers.
    final average = live ? d?.average : bus.rating;
    final count = live ? (d?.count ?? 0) : 2872;
    final percent = live
        ? (d?.percent ?? const {5: 0, 4: 0, 3: 0, 2: 0, 1: 0})
        : const {5: 72, 4: 18, 3: 7, 2: 2, 1: 1};

    if (live && (average == null || count == 0)) {
      return SectionCard(
        title: context.l10n.ratingsReviews,
        icon: Icons.star_rounded,
        iconColor: AppColors.star,
        child: Row(
          children: [
            NewBusChip(),
            SizedBox(width: 10),
            Expanded(
              child: Text(
                context.l10n.noReviewsYet,
                style: TextStyle(fontSize: 12.5, color: AppColors.textGrey),
              ),
            ),
          ],
        ),
      );
    }

    final avg = average ?? 0;
    return SectionCard(
      title: context.l10n.ratingsReviews,
      icon: Icons.star_rounded,
      iconColor: AppColors.star,
      trailing: const Icon(Icons.chevron_right),
      child: Column(
        children: [
          Row(
            children: [
              Column(
                children: [
                  Text(
                    avg.toStringAsFixed(1),
                    style: const TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  Row(
                    children: List.generate(
                      5,
                      (i) => Icon(
                        avg >= i + 1
                            ? Icons.star_rounded
                            : (avg > i
                                  ? Icons.star_half_rounded
                                  : Icons.star_outline_rounded),
                        color: AppColors.star,
                        size: 18,
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    context.l10n.reviewsCountN(count),
                    style: TextStyle(fontSize: 12, color: AppColors.textGrey),
                  ),
                ],
              ),
              const SizedBox(width: 18),
              Expanded(
                child: Column(
                  children: [5, 4, 3, 2, 1].map((star) {
                    final p = percent[star] ?? 0;
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 2),
                      child: Row(
                        children: [
                          Text(
                            '$star',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const Icon(
                            Icons.star,
                            color: AppColors.star,
                            size: 13,
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(4),
                              child: LinearProgressIndicator(
                                value: p / 100,
                                minHeight: 6,
                                backgroundColor: AppColors.border,
                                valueColor: const AlwaysStoppedAnimation<Color>(
                                  AppColors.orange,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          SizedBox(
                            width: 32,
                            child: Text(
                              '$p%',
                              textAlign: TextAlign.end,
                              style: TextStyle(
                                fontSize: 11.5,
                                color: AppColors.textGrey,
                              ),
                            ),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
          if (d != null)
            ...d.reviews
                .take(3)
                .map(
                  (r) => Padding(
                    padding: const EdgeInsets.only(top: 12),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        CircleAvatar(
                          radius: 15,
                          backgroundColor: AppColors.tint,
                          child: Text(
                            r.name.isEmpty ? '?' : r.name[0].toUpperCase(),
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              color: AppColors.primaryDark,
                            ),
                          ),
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
                                      r.name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 13,
                                      ),
                                    ),
                                  ),
                                  ...List.generate(
                                    5,
                                    (i) => Icon(
                                      Icons.star_rounded,
                                      size: 13,
                                      color: i < r.rating
                                          ? AppColors.star
                                          : AppColors.border,
                                    ),
                                  ),
                                ],
                              ),
                              if (r.comment.isNotEmpty)
                                Text(
                                  r.comment,
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    color: AppColors.textGrey,
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
        ],
      ),
    );
  }

  Widget _galleryCard(String label, Color color, IconData icon) {
    return Expanded(
      child: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [color, color.withValues(alpha: 0.72)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(14),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: Colors.white, size: 32),
            const SizedBox(height: 4),
            Text(
              label,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _stopPreview(Color dotColor, String title, String sub, String time) {
    return Row(
      children: [
        Container(
          width: 12,
          height: 12,
          decoration: BoxDecoration(color: dotColor, shape: BoxShape.circle),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 13.5,
                ),
              ),
              Text(
                sub,
                style: TextStyle(fontSize: 12, color: AppColors.textGrey),
              ),
            ],
          ),
        ),
        Text(
          time,
          style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5),
        ),
      ],
    );
  }
}
