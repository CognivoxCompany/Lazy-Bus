import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class BusDetailsScreen extends StatelessWidget {
  const BusDetailsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final bus = BookingDraft.instance.bus ?? DummyData.buses.first;
    final allAmenities = [
      'AC',
      'Sleeper',
      'Wi-Fi',
      'Charging',
      'TV',
      'Water',
      'Blanket',
      'More',
    ];
    final ratingBars = [
      (5, 0.72, '72%'),
      (4, 0.18, '18%'),
      (3, 0.07, '7%'),
      (2, 0.02, '2%'),
      (1, 0.01, '1%'),
    ];

    return HeaderScaffold(
      title: 'Bus Details',
      headerHeight: 170,
      bottomBar: BottomPriceBar(
        amount: rupee(bus.price),
        label: 'per seat',
        middle: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.event_seat_outlined,
                color: AppColors.green, size: 18),
            const SizedBox(width: 4),
            Flexible(
              child: Text('${bus.seatsLeft} Seats Available',
                  style: const TextStyle(
                      color: AppColors.green,
                      fontWeight: FontWeight.w700,
                      fontSize: 12)),
            ),
          ],
        ),
        buttonText: 'Select Seat',
        onTap: () => Navigator.pushNamed(context, '/seats'),
      ),
      children: [
        AppCard(
          child: Column(
            children: [
              OperatorHeader.bus(
                bus,
                badge: const Pill('👑 Popular',
                    color: AppColors.textDark,
                    bg: AppColors.orangeLight,
                    fontSize: 12),
              ),
              const SizedBox(height: 14),
              TimeRow.bus(bus),
            ],
          ),
        ),
        const SectionTitle('Amenities'),
        GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisCount: 4,
          childAspectRatio: 0.92,
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          children: allAmenities.map((a) {
            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              decoration: BoxDecoration(
                color: Colors.white,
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
                    child: Icon(amenityIcon(a),
                        color: AppColors.primary, size: 22),
                  ),
                  const SizedBox(height: 6),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(a,
                        style: const TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w600)),
                  ),
                ],
              ),
            );
          }).toList(),
        ),
        const SizedBox(height: 14),
        SizedBox(
          height: 86,
          child: Row(
            children: [
              _galleryCard('Exterior View', AppColors.primary,
                  Icons.directions_bus_filled_rounded),
              const SizedBox(width: 8),
              _galleryCard('Lower Berth', AppColors.purple, Icons.bed_rounded),
              const SizedBox(width: 8),
              _galleryCard('+6 Photos', AppColors.primaryDark,
                  Icons.photo_library_outlined),
            ],
          ),
        ),
        const SizedBox(height: 14),
        SectionCard(
          title: 'Boarding & Dropping Points',
          icon: Icons.location_on_outlined,
          trailing: const Icon(Icons.chevron_right),
          child: InkWell(
            onTap: () => Navigator.pushNamed(context, '/boarding'),
            child: Column(
              children: [
                _stopPreview(
                  AppColors.green,
                  'Boarding: ${DummyData.boardingPoints.first.name}',
                  DummyData.boardingPoints.first.address,
                  DummyData.boardingPoints.first.time,
                ),
                const Divider(height: 16),
                _stopPreview(
                  AppColors.red,
                  'Dropping: ${DummyData.droppingPoints.first.name}',
                  DummyData.droppingPoints.first.address,
                  '${DummyData.droppingPoints.first.time} (+1 Day)',
                ),
              ],
            ),
          ),
        ),
        SectionCard(
          title: 'Ratings & Reviews',
          icon: Icons.star_rounded,
          iconColor: AppColors.star,
          trailing: const Icon(Icons.chevron_right),
          child: Row(
            children: [
              Column(
                children: [
                  Text('${bus.rating}',
                      style: const TextStyle(
                          fontSize: 32, fontWeight: FontWeight.w900)),
                  Row(
                    children: List.generate(
                      5,
                      (i) => Icon(
                        i < 4 ? Icons.star_rounded : Icons.star_half_rounded,
                        color: AppColors.star,
                        size: 18,
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  const Text('(2,872 Reviews)',
                      style: TextStyle(fontSize: 12, color: AppColors.textGrey)),
                ],
              ),
              const SizedBox(width: 18),
              Expanded(
                child: Column(
                  children: ratingBars.map((r) {
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 2),
                      child: Row(
                        children: [
                          Text('${r.$1}',
                              style: const TextStyle(
                                  fontSize: 12, fontWeight: FontWeight.w700)),
                          const Icon(Icons.star,
                              color: AppColors.star, size: 13),
                          const SizedBox(width: 6),
                          Expanded(
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(4),
                              child: LinearProgressIndicator(
                                value: r.$2,
                                minHeight: 6,
                                backgroundColor: AppColors.border,
                                valueColor: const AlwaysStoppedAnimation<Color>(
                                    AppColors.orange),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          SizedBox(
                            width: 28,
                            child: Text(r.$3,
                                textAlign: TextAlign.end,
                                style: const TextStyle(
                                    fontSize: 11.5, color: AppColors.textGrey)),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
      ],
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
            Text(label,
                style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700)),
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
              Text(title,
                  style: const TextStyle(
                      fontWeight: FontWeight.w700, fontSize: 13.5)),
              Text(sub,
                  style: const TextStyle(
                      fontSize: 12, color: AppColors.textGrey)),
            ],
          ),
        ),
        Text(time,
            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
      ],
    );
  }
}
