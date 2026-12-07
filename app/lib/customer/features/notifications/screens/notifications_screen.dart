import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  int _tab = 0;
  bool _allRead = false;

  @override
  Widget build(BuildContext context) {
    final tabs = [
      (Icons.notifications_none, 'All (12)'),
      (Icons.calendar_today_outlined, 'Bookings (5)'),
      (Icons.local_offer_outlined, 'Offers (6)'),
      (Icons.campaign_outlined, 'Updates (1)'),
    ];

    final filtered = DummyData.notifications.where((n) {
      if (_tab == 1) return n.type == NotifType.booking;
      if (_tab == 2) return n.type == NotifType.offer;
      if (_tab == 3) return n.type == NotifType.update;
      return true;
    }).toList();

    final sections = ['Today', 'Yesterday', 'Earlier'];

    return HeaderScaffold(
      title: 'Notifications',
      subtitle: 'Booking updates and promotional offers',
      headerHeight: 190,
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
                        horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: active ? AppColors.primary : Colors.white,
                      borderRadius: BorderRadius.circular(22),
                      border: Border.all(
                          color: active ? AppColors.primary : AppColors.border),
                    ),
                    child: Row(
                      children: [
                        Icon(tabs[i].$1,
                            size: 16,
                            color: active ? Colors.white : AppColors.textDark),
                        const SizedBox(width: 5),
                        Text(tabs[i].$2,
                            style: TextStyle(
                                color:
                                    active ? Colors.white : AppColors.textDark,
                                fontWeight: FontWeight.w700,
                                fontSize: 12.5)),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
        const SizedBox(height: 12),
        ...sections.map((sec) {
          final items = filtered.where((n) => n.section == sec).toList();
          if (items.isEmpty) return const SizedBox.shrink();
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(sec,
                        style: const TextStyle(
                            fontSize: 16, fontWeight: FontWeight.w800)),
                    if (sec == 'Today')
                      InkWell(
                        onTap: () => setState(() => _allRead = true),
                        child: const Row(
                          children: [
                            Icon(Icons.check_circle_outline,
                                size: 17, color: AppColors.primary),
                            SizedBox(width: 4),
                            Text('Mark all as read',
                                style: TextStyle(
                                    color: AppColors.primary,
                                    fontWeight: FontWeight.w600,
                                    fontSize: 13)),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
              ...items.map((n) {
                final unread = n.unread && !_allRead;
                return AppCard(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  color: n.type == NotifType.offer && unread
                      ? const Color(0xFFFFF4F6)
                      : unread
                          ? AppColors.greenLight.withValues(alpha: 0.6)
                          : Colors.white,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (unread)
                        Padding(
                          padding: const EdgeInsets.only(top: 16, right: 6),
                          child: Container(
                            width: 7,
                            height: 7,
                            decoration: const BoxDecoration(
                                color: AppColors.primary,
                                shape: BoxShape.circle),
                          ),
                        ),
                      Container(
                        width: 42,
                        height: 42,
                        decoration: BoxDecoration(
                          color: n.color.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Icon(n.icon, color: n.color, size: 22),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(n.title,
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                          fontSize: 14)),
                                ),
                                Text(n.time,
                                    style: const TextStyle(
                                        fontSize: 11,
                                        color: AppColors.textGrey)),
                              ],
                            ),
                            const SizedBox(height: 3),
                            Text(n.body,
                                style: const TextStyle(
                                    fontSize: 12.5, color: AppColors.textGrey)),
                          ],
                        ),
                      ),
                      const SizedBox(width: 4),
                      const Padding(
                        padding: EdgeInsets.only(top: 10),
                        child: Icon(Icons.chevron_right, size: 18),
                      ),
                    ],
                  ),
                );
              }),
            ],
          );
        }),
      ],
    );
  }
}
