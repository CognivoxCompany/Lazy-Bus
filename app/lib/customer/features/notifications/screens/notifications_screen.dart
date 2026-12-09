import 'package:flutter/material.dart';

import '../../../../core/network/account_api.dart';
import '../../../../core/network/booking_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  static const _tabKeys = ['all', 'booking', 'offer', 'update'];
  List<String> get _tabLabels => [
        context.l10n.all,
        context.l10n.notifTabBookings,
        context.l10n.navOffers,
        context.l10n.notifTabUpdates,
      ];
  final _api = AccountApi.instance;

  int _tab = 0;
  final List<AppNotice> _items = [];
  Map<String, int> _counts = const {};
  int _page = 0;
  bool _hasMore = false;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  int _request = 0;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool more = false}) async {
    if (more && (_loadingMore || !_hasMore)) return;
    final req = ++_request;
    setState(() {
      if (more) {
        _loadingMore = true;
      } else {
        _loading = true;
        _error = null;
      }
    });
    try {
      final r = await _api.notifications(
        tab: _tabKeys[_tab],
        page: more ? _page + 1 : 1,
      );
      if (!mounted || req != _request) return;
      setState(() {
        if (!more) _items.clear();
        _items.addAll(r.items);
        _counts = r.counts;
        _page = r.page;
        _hasMore = r.hasMore;
        _loading = false;
        _loadingMore = false;
      });
    } catch (e) {
      if (!mounted || req != _request) return;
      setState(() {
        _loading = false;
        _loadingMore = false;
        _error = '$e';
      });
    }
  }

  Future<void> _markAll() async {
    try {
      await _api.markRead(all: true);
      if (!mounted) return;
      setState(() {
        for (final n in _items) {
          n.read = true;
        }
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('$e')));
      }
    }
  }

  Future<void> _open(AppNotice n) async {
    if (!n.read) {
      setState(() => n.read = true);
      _api.markRead(ids: [n.id]).catchError((_) {});
    }
    if (n.bookingId.isEmpty) return;
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (_) => const Center(child: CircularProgressIndicator()),
    );
    try {
      final b = await BookingApi.instance.booking(n.bookingId);
      if (!mounted) return;
      Navigator.pop(context);
      Navigator.pushNamed(context, '/ticket', arguments: b);
    } catch (e) {
      if (!mounted) return;
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  static String _section(DateTime t) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final day = DateTime(t.year, t.month, t.day);
    final diff = today.difference(day).inDays;
    if (diff <= 0) return 'Today';
    if (diff == 1) return 'Yesterday';
    return 'Earlier';
  }

  static String _time(DateTime t) {
    final h = t.hour % 12 == 0 ? 12 : t.hour % 12;
    final clock =
        '${h.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')} ${t.hour >= 12 ? 'PM' : 'AM'}';
    return _section(t) == 'Earlier'
        ? '${t.day} ${monthShort(t.month)}'
        : clock;
  }

  static (IconData, Color) _look(AppNotice n) {
    switch (n.type) {
      case 'booking_confirmed':
        return (Icons.check_circle_outline, AppColors.green);
      case 'booking_cancelled':
        return (Icons.cancel_outlined, AppColors.red);
      case 'booking_rescheduled':
        return (Icons.event_repeat_outlined, AppColors.primary);
      case 'cancel_requested':
        return (Icons.hourglass_top_rounded, AppColors.orange);
      case 'cancel_rejected':
        return (Icons.info_outline_rounded, AppColors.red);
      case 'referral_reward':
        return (Icons.card_giftcard_outlined, AppColors.purple);
      case 'offer':
        return (Icons.local_offer_outlined, const Color(0xFFE91E63));
      case 'support_update':
        return (Icons.support_agent_outlined, AppColors.primary);
      default:
        return (Icons.campaign_outlined, AppColors.orange);
    }
  }

  @override
  Widget build(BuildContext context) {
    final icons = [
      Icons.notifications_none,
      Icons.calendar_today_outlined,
      Icons.local_offer_outlined,
      Icons.campaign_outlined,
    ];
    final tabs = [
      for (var i = 0; i < _tabKeys.length; i++)
        (
          icons[i],
          _counts.isEmpty
              ? _tabLabels[i]
              : '${_tabLabels[i]} (${_counts[_tabKeys[i]] ?? 0})',
        ),
    ];
    final sections = ['Today', 'Yesterday', 'Earlier'];
    final anyUnread = _items.any((n) => !n.read);

    return HeaderScaffold(
      title: context.l10n.notifications,
      subtitle: context.l10n.notificationsSub,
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
                  onTap: () {
                    if (_tab == i) return;
                    setState(() => _tab = i);
                    _load();
                  },
                  borderRadius: BorderRadius.circular(22),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: active ? AppColors.primary : AppColors.surface,
                      borderRadius: BorderRadius.circular(22),
                      border: Border.all(
                        color: active ? AppColors.primary : AppColors.border,
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          tabs[i].$1,
                          size: 16,
                          color: active ? Colors.white : AppColors.textDark,
                        ),
                        const SizedBox(width: 5),
                        Text(
                          tabs[i].$2,
                          style: TextStyle(
                            color: active ? Colors.white : AppColors.textDark,
                            fontWeight: FontWeight.w700,
                            fontSize: 12.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
        const SizedBox(height: 12),
        if (_loading)
          const Padding(
            padding: EdgeInsets.all(40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error != null || _items.isEmpty)
          AppCard(
            child: Column(
              children: [
                Icon(
                  _error != null
                      ? Icons.cloud_off_outlined
                      : Icons.notifications_off_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                const SizedBox(height: 8),
                Text(
                  _error ?? context.l10n.noNotificationsYet,
                  textAlign: TextAlign.center,
                ),
                if (_error != null)
                  TextButton.icon(
                    onPressed: _load,
                    icon: const Icon(Icons.refresh),
                    label: Text(context.l10n.tryAgain),
                  ),
              ],
            ),
          ),
        if (!_loading)
          ...sections.map((sec) {
            final items = _items
                .where((n) => _section(n.createdAt) == sec)
                .toList();
            if (items.isEmpty) return const SizedBox.shrink();
            final first = sections.firstWhere(
              (x) => _items.any((n) => _section(n.createdAt) == x),
            );
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        switch (sec) {
                          'Today' => context.l10n.today,
                          'Yesterday' => context.l10n.yesterday,
                          _ => context.l10n.earlier,
                        },
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      if (sec == first && anyUnread)
                        InkWell(
                          onTap: _markAll,
                          child: Row(
                            children: [
                              Icon(
                                Icons.check_circle_outline,
                                size: 17,
                                color: AppColors.primary,
                              ),
                              SizedBox(width: 4),
                              Text(
                                context.l10n.markAllRead,
                                style: TextStyle(
                                  color: AppColors.primary,
                                  fontWeight: FontWeight.w600,
                                  fontSize: 13,
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
                ...items.map((n) {
                  final unread = !n.read;
                  final (icon, color) = _look(n);
                  return AppCard(
                    onTap: () => _open(n),
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(12),
                    color: n.tab == 'offer' && unread
                        ? AppColors.pinkLight
                        : unread
                        ? AppColors.greenLight.withValues(alpha: 0.6)
                        : AppColors.surface,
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
                                shape: BoxShape.circle,
                              ),
                            ),
                          ),
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            color: color.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(icon, color: color, size: 22),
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
                                      n.title,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 14,
                                      ),
                                    ),
                                  ),
                                  Text(
                                    _time(n.createdAt),
                                    style: TextStyle(
                                      fontSize: 11,
                                      color: AppColors.textGrey,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 3),
                              Text(
                                n.message,
                                style: TextStyle(
                                  fontSize: 12.5,
                                  color: AppColors.textGrey,
                                ),
                              ),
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
        if (_hasMore && !_loading)
          Center(
            child: _loadingMore
                ? const Padding(
                    padding: EdgeInsets.all(12),
                    child: CircularProgressIndicator(),
                  )
                : TextButton(
                    onPressed: () => _load(more: true),
                    child: Text(context.l10n.loadMore),
                  ),
          ),
      ],
    );
  }
}
