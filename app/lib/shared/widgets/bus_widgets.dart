import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../models/models.dart';
import 'buttons.dart';
import '../../l10n/l10n.dart';

/// Rupees with paise when there are any: 1050 -> "₹1,050", 1050.5 -> "₹1,050.50".
String money(num v) {
  final paise = (v * 100).round();
  final whole = rupee(paise ~/ 100);
  final rest = paise % 100;
  return rest == 0 ? whole : '$whole.${rest.toString().padLeft(2, '0')}';
}

String rupee(int v) {
  final s = v.toString();
  if (s.length <= 3) return '₹$s';
  final last3 = s.substring(s.length - 3);
  var rest = s.substring(0, s.length - 3);
  final parts = <String>[];
  while (rest.length > 2) {
    parts.insert(0, rest.substring(rest.length - 2));
    rest = rest.substring(0, rest.length - 2);
  }
  if (rest.isNotEmpty) parts.insert(0, rest);
  return '₹${parts.join(',')},$last3';
}

IconData amenityIcon(String a) {
  switch (a) {
    case 'AC':
      return Icons.ac_unit;
    case 'Non-AC':
      return Icons.air;
    case 'Sleeper':
      return Icons.bed_outlined;
    case 'Seater':
      return Icons.event_seat_outlined;
    case 'Wi-Fi':
      return Icons.wifi;
    case 'Charging':
      return Icons.power_outlined;
    case 'TV':
      return Icons.live_tv_outlined;
    case 'Luggage':
      return Icons.luggage_outlined;
    case 'USB Port':
      return Icons.usb;
    case 'Pillow':
      return Icons.crop_square;
    case 'Water':
      return Icons.water_drop_outlined;
    case 'Blanket':
      return Icons.dry_cleaning_outlined;
    case 'GPS':
      return Icons.location_on_outlined;
    case 'Charging Port':
      return Icons.power_outlined;
    case 'Sleeper Berth':
      return Icons.bed_outlined;
    case 'TV / Entertainment':
      return Icons.live_tv_outlined;
    case 'Water Bottle':
      return Icons.water_drop_outlined;
    case 'Reading Light':
      return Icons.light_outlined;
    case 'CCTV':
      return Icons.videocam_outlined;
    case 'Emergency Exit':
      return Icons.exit_to_app_rounded;
    case 'Restroom':
      return Icons.wc_rounded;
    case 'Snacks / Meal':
      return Icons.restaurant_outlined;
    default:
      return Icons.more_horiz;
  }
}

/// Operator ka logo (purple/orange/blue swoosh).
class OperatorLogo extends StatelessWidget {
  final Color color;
  final double size;
  const OperatorLogo({super.key, required this.color, this.size = 56});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Icon(Icons.waves_rounded, color: color, size: size * 0.65),
    );
  }
}

class RatingChip extends StatelessWidget {
  final double rating;
  final String count;
  final bool showReviews;
  const RatingChip({
    super.key,
    required this.rating,
    required this.count,
    this.showReviews = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: AppColors.orangeLight,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.star_rounded, color: AppColors.star, size: 18),
          const SizedBox(width: 3),
          Text(
            '$rating',
            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
          ),
          const SizedBox(width: 3),
          Text(
            showReviews ? context.l10n.reviewsCount(count) : '($count)',
            style: const TextStyle(fontSize: 12),
          ),
        ],
      ),
    );
  }
}

/// Bus photo (live buses) or the coloured bus tile (no photo / offline).
class BusPhoto extends StatelessWidget {
  final Bus bus;
  final double width;
  final double height;
  final double radius;
  const BusPhoto({
    super.key,
    required this.bus,
    required this.width,
    required this.height,
    this.radius = 10,
  });

  @override
  Widget build(BuildContext context) {
    final tile = Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [bus.color, bus.color.withValues(alpha: 0.7)],
        ),
        borderRadius: BorderRadius.circular(radius),
      ),
      child: Icon(
        Icons.directions_bus_filled_rounded,
        color: Colors.white,
        size: height * 0.64,
      ),
    );
    if (bus.imageUrl.isEmpty) return tile;
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: Image.network(
        bus.imageUrl,
        width: width,
        height: height,
        fit: BoxFit.cover,
        cacheWidth: width.isFinite ? (width * 3).round() : null,
        loadingBuilder: (_, child, progress) => progress == null ? child : tile,
        errorBuilder: (_, _, _) => tile,
      ),
    );
  }
}

/// Shown instead of the rating for a bus that has no reviews yet.
class NewBusChip extends StatelessWidget {
  const NewBusChip({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: AppColors.tint,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        context.l10n.newBadge,
        style: TextStyle(
          fontWeight: FontWeight.w800,
          fontSize: 12,
          color: AppColors.primaryDark,
        ),
      ),
    );
  }
}

/// 10:00 PM ---5h 30m--- 03:30 AM +1 Day
class TimeRow extends StatelessWidget {
  final String depTime;
  final String depPlace;
  final String arrTime;
  final String arrPlace;
  final String duration;
  final bool nextDay;
  final double timeSize;

  const TimeRow({
    super.key,
    required this.depTime,
    required this.depPlace,
    required this.arrTime,
    required this.arrPlace,
    required this.duration,
    this.nextDay = true,
    this.timeSize = 20,
  });

  factory TimeRow.bus(Bus b, {double timeSize = 20}) => TimeRow(
    depTime: b.depTime,
    depPlace: b.depPlace,
    arrTime: b.arrTime,
    arrPlace: b.arrPlace,
    duration: b.duration,
    nextDay: b.nextDay,
    timeSize: timeSize,
  );

  @override
  Widget build(BuildContext context) {
    final t = TextStyle(fontSize: timeSize, fontWeight: FontWeight.w800);
    final p = TextStyle(fontSize: 13, color: AppColors.textGrey);
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          flex: 4,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              FittedBox(child: Text(depTime, style: t)),
              Text(
                depPlace,
                style: p,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
        Expanded(
          flex: 3,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Column(
              children: [
                // One line always ("7h 00m" never wraps).
                FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    duration,
                    maxLines: 1,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textGrey,
                    ),
                  ),
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    _dot(),
                    Expanded(
                      child: Container(height: 2, color: AppColors.border),
                    ),
                    _dot(),
                  ],
                ),
              ],
            ),
          ),
        ),
        Expanded(
          flex: 5,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              FittedBox(
                child: Row(
                  children: [
                    Text(arrTime, style: t),
                    if (nextDay)
                      Padding(
                        padding: const EdgeInsets.only(left: 4),
                        child: Text(
                          context.l10n.plusOneDay,
                          style: const TextStyle(
                            color: AppColors.orange,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              Text(
                arrPlace,
                style: p,
                textAlign: TextAlign.end,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _dot() => Container(
    width: 8,
    height: 8,
    decoration: BoxDecoration(
      color: AppColors.textGrey,
      shape: BoxShape.circle,
    ),
  );
}

/// Journey row with bus icon in middle (bookings / ticket).
class JourneyRow extends StatelessWidget {
  final Booking b;
  final bool compact;
  const JourneyRow(this.b, {super.key, this.compact = false});

  @override
  Widget build(BuildContext context) {
    const city = TextStyle(fontSize: 16, fontWeight: FontWeight.w800);
    final date = TextStyle(fontSize: 12.5, color: AppColors.textGrey);
    final time = TextStyle(
      fontSize: compact ? 13 : 19,
      fontWeight: FontWeight.w800,
    );
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          flex: 5,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                b.fromCity,
                style: city,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              Text(
                compact ? '${b.depDate} • ${b.depTime}' : b.depDate,
                style: date,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              if (!compact) Text(b.depTime, style: time),
            ],
          ),
        ),
        Expanded(
          flex: 3,
          child: Column(
            children: [
              const SizedBox(height: 6),
              Row(
                children: [
                  const Expanded(child: _Dashes()),
                  Icon(
                    Icons.directions_bus_rounded,
                    color: AppColors.textDark,
                    size: 24,
                  ),
                  const Expanded(child: _Dashes()),
                ],
              ),
              Text(
                b.duration,
                style: TextStyle(fontSize: 12, color: AppColors.textGrey),
              ),
            ],
          ),
        ),
        Expanded(
          flex: 5,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                b.toCity,
                style: city,
                textAlign: TextAlign.end,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              Text(
                compact ? '${b.arrDate} • ${b.arrTime}' : b.arrDate,
                style: date,
                textAlign: TextAlign.end,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              if (!compact) Text(b.arrTime, style: time),
            ],
          ),
        ),
      ],
    );
  }
}

class _Dashes extends StatelessWidget {
  const _Dashes();
  @override
  Widget build(BuildContext context) {
    return Row(
      children: List.generate(
        4,
        (_) => Expanded(
          child: Container(
            height: 1.5,
            margin: const EdgeInsets.symmetric(horizontal: 1.5),
            color: AppColors.textGrey,
          ),
        ),
      ),
    );
  }
}

/// Operator logo + naam + type + rating (booking flow cards ka top part).
class OperatorHeader extends StatelessWidget {
  final String operator;
  final String type;
  final Color color;
  final double? rating;
  final String? ratingCount;
  final Widget? trailing;
  final Widget? badge;

  const OperatorHeader({
    super.key,
    required this.operator,
    required this.type,
    required this.color,
    this.rating,
    this.ratingCount,
    this.trailing,
    this.badge,
  });

  factory OperatorHeader.bus(Bus b, {Widget? badge}) => OperatorHeader(
    operator: b.operator,
    type: b.type,
    color: AppColors.purple,
    rating: b.hasRating ? b.rating : null,
    ratingCount: b.ratingCount,
    badge: badge,
    trailing: b.hasRating ? null : const NewBusChip(),
  );

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        OperatorLogo(color: color),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                operator,
                style: const TextStyle(
                  fontSize: 19,
                  fontWeight: FontWeight.w800,
                ),
              ),
              Text(
                type,
                style: TextStyle(fontSize: 14, color: AppColors.textGrey),
              ),
              if (badge != null)
                Padding(padding: const EdgeInsets.only(top: 6), child: badge),
            ],
          ),
        ),
        // Shrinks to fit when the label is long (e.g. Hindi), never overflows,
        // and never takes more than a third of the row from the operator name.
        ConstrainedBox(
          constraints: BoxConstraints(
            maxWidth: MediaQuery.sizeOf(context).width * 0.3,
          ),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child:
                trailing ??
                (rating != null
                    ? RatingChip(
                        rating: rating!,
                        count: ratingCount!,
                        showReviews: true,
                      )
                    : const SizedBox()),
          ),
        ),
      ],
    );
  }
}

/// Icon + label + value (Seats 4A,4B | Passengers 2 | Total ₹1,518).
class InfoItem extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final String? extra;
  final Color? iconColor;
  final Color? valueColor;
  final double valueSize;

  const InfoItem({
    super.key,
    required this.icon,
    required this.label,
    required this.value,
    this.extra,
    this.iconColor,
    this.valueColor,
    this.valueSize = 16,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, color: iconColor ?? AppColors.textDark, size: 26),
        const SizedBox(width: 6),
        Flexible(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 12.5),
              ),
              Text(
                value,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: valueSize,
                  fontWeight: FontWeight.w800,
                  color: valueColor ?? AppColors.textDark,
                ),
              ),
              if (extra != null)
                Text(
                  extra!,
                  style: TextStyle(fontSize: 12, color: AppColors.textGrey),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Row of InfoItems with vertical dividers.
class InfoStrip extends StatelessWidget {
  final List<Widget> items;
  const InfoStrip(this.items, {super.key});

  @override
  Widget build(BuildContext context) {
    final children = <Widget>[];
    for (var i = 0; i < items.length; i++) {
      children.add(Expanded(child: Center(child: items[i])));
      if (i != items.length - 1) {
        children.add(Container(width: 1, height: 40, color: AppColors.border));
      }
    }
    return IntrinsicHeight(child: Row(children: children));
  }
}

class StatusChip extends StatelessWidget {
  final BookingStatus status;
  final bool travelledLabel;
  const StatusChip(this.status, {super.key, this.travelledLabel = false});

  @override
  Widget build(BuildContext context) {
    switch (status) {
      case BookingStatus.upcoming:
        return _Chip(
          context.l10n.statusUpcoming,
          Icons.calendar_today_outlined,
          AppColors.green,
          AppColors.greenLight,
        );
      case BookingStatus.completed:
        return travelledLabel
            ? _Chip(
                context.l10n.statusTravelled,
                Icons.calendar_today_outlined,
                AppColors.primary,
                AppColors.tint,
              )
            : _Chip(
                context.l10n.statusCompleted,
                Icons.check_circle,
                AppColors.green,
                AppColors.greenLight,
              );
      case BookingStatus.cancelled:
        return _Chip(
          context.l10n.statusCancelled,
          Icons.cancel_outlined,
          AppColors.red,
          AppColors.redLight,
        );
    }
  }
}

class _Chip extends StatelessWidget {
  final String text;
  final IconData icon;
  final Color color;
  final Color bg;
  const _Chip(this.text, this.icon, this.color, this.bg);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 17),
          const SizedBox(width: 5),
          Text(
            text,
            style: TextStyle(
              color: color,
              fontWeight: FontWeight.w700,
              fontSize: 13.5,
            ),
          ),
        ],
      ),
    );
  }
}

/// Neeche fixed bar: ₹ amount | beech ka widget | orange button.
class BottomPriceBar extends StatelessWidget {
  final String amount;
  final String label;
  final Widget? middle;
  final String buttonText;
  final VoidCallback onTap;

  /// Label above the amount (e.g. "Total Fare") instead of below it.
  final bool labelOnTop;

  const BottomPriceBar({
    super.key,
    required this.amount,
    required this.label,
    this.labelOnTop = false,
    this.middle,
    required this.buttonText,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(
        16,
        10,
        16,
        10 + MediaQuery.of(context).padding.bottom,
      ),
      decoration: BoxDecoration(
        color: AppColors.surface,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 12,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: Row(
        children: [
          Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (labelOnTop) Text(label, style: const TextStyle(fontSize: 13)),
              Text(
                amount,
                style: const TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.w900,
                ),
              ),
              if (!labelOnTop)
                Text(
                  label,
                  style: TextStyle(fontSize: 13, color: AppColors.textGrey),
                ),
            ],
          ),
          if (middle != null) ...[
            Container(
              width: 1,
              height: 36,
              margin: const EdgeInsets.symmetric(horizontal: 10),
              color: AppColors.border,
            ),
            Flexible(child: middle!),
          ],
          const SizedBox(width: 10),
          Expanded(
            flex: middle != null ? 2 : 1,
            child: GradientButton(
              label: buttonText,
              trailingIcon: Icons.arrow_forward,
              onTap: onTap,
              height: 50,
              fontSize: 15.5,
            ),
          ),
        ],
      ),
    );
  }
}
