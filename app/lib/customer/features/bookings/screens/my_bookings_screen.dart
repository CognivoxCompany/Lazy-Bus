import 'package:flutter/material.dart';

import '../../../../core/network/booking_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../widgets/booking_actions.dart';
import '../widgets/ticket_tools.dart';

class MyBookingsScreen extends StatefulWidget {
  final bool inShell;
  const MyBookingsScreen({super.key, this.inShell = false});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends State<MyBookingsScreen> {
  static const _views = ['all', 'upcoming', 'completed', 'cancelled'];
  static const _labels = ['All', 'Upcoming', 'Completed', 'Cancelled'];

  int _tab = 0;
  final List<Booking> _items = [];
  Map<String, int> _counts = const {};
  int _page = 0;
  bool _hasMore = false;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool more = false}) async {
    if (more && (_loadingMore || !_hasMore)) return;
    final tab = _tab;
    setState(() {
      if (more) {
        _loadingMore = true;
      } else {
        _loading = true;
        _error = null;
      }
    });
    try {
      final r = await BookingApi.instance.bookings(
        view: _views[tab],
        page: more ? _page + 1 : 1,
      );
      if (!mounted || tab != _tab) return;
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
      if (!mounted || tab != _tab) return;
      setState(() {
        _loading = false;
        _loadingMore = false;
        if (more) {
          ScaffoldMessenger.of(context)
              .showSnackBar(SnackBar(content: Text('$e')));
        } else {
          _error = '$e';
        }
      });
    }
  }

  void _switchTab(int i) {
    if (i == _tab) return;
    setState(() => _tab = i);
    _load();
  }

  Future<void> _cancel(Booking b) async {
    if (await cancelBookingFlow(context, b)) _load();
  }

  @override
  Widget build(BuildContext context) {
    final tabs = [
      for (var i = 0; i < _labels.length; i++)
        _counts.isEmpty
            ? _labels[i]
            : '${_labels[i]} (${_counts[_views[i]] ?? 0})',
    ];

    return HeaderScaffold(
      title: 'My Bookings',
      subtitle: 'Manage your bus tickets, track, cancel or download',
      showBack: !widget.inShell,
      showMenu: widget.inShell,
      showBell: true,
      headerHeight: 195,
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: List.generate(tabs.length, (i) {
              final active = _tab == i;
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: InkWell(
                  onTap: () => _switchTab(i),
                  borderRadius: BorderRadius.circular(22),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 9,
                    ),
                    decoration: BoxDecoration(
                      color: active ? AppColors.primary : Colors.white,
                      borderRadius: BorderRadius.circular(22),
                      border: Border.all(
                        color: active ? AppColors.primary : AppColors.border,
                      ),
                    ),
                    child: Text(
                      tabs[i],
                      style: TextStyle(
                        color: active ? Colors.white : AppColors.textDark,
                        fontWeight: FontWeight.w700,
                        fontSize: 13,
                      ),
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
        const SizedBox(height: 12),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton.icon(
            onPressed: () => Navigator.pushNamed(context, '/history'),
            icon: const Icon(Icons.history, size: 18),
            label: const Text('View Full Booking History'),
          ),
        ),
        if (_loading)
          const Padding(
            padding: EdgeInsets.all(40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error != null)
          _message(Icons.cloud_off_outlined, _error!, retry: true)
        else if (_items.isEmpty)
          _message(
            Icons.confirmation_number_outlined,
            _tab == 0
                ? 'No bookings yet. Your tickets will show here after you book a bus.'
                : 'No ${_labels[_tab].toLowerCase()} bookings.',
          )
        else ...[
          ..._items.map((b) => _bookingCard(context, b)),
          if (_hasMore)
            Center(
              child: _loadingMore
                  ? const Padding(
                      padding: EdgeInsets.all(12),
                      child: CircularProgressIndicator(),
                    )
                  : TextButton(
                      onPressed: () => _load(more: true),
                      child: const Text('Load more'),
                    ),
            ),
        ],
      ],
    );
  }

  Widget _bookingCard(BuildContext context, Booking b) {
    return AppCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        children: [
          OperatorHeader(
            operator: b.operator,
            type: b.type,
            color: b.color,
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                StatusChip(b.status),
                const SizedBox(width: 4),
                const Icon(
                  Icons.more_vert,
                  size: 20,
                  color: AppColors.textGrey,
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          JourneyRow(b),
          const Divider(height: 20),
          InfoStrip([
            InfoItem(
              icon: Icons.event_seat_outlined,
              label: 'Seats',
              value: b.seats,
              valueSize: 13.5,
            ),
            InfoItem(
              icon: Icons.people_outline,
              label: 'Passengers',
              value: '${b.passengers}',
              valueSize: 14,
            ),
            InfoItem(
              icon: Icons.confirmation_number_outlined,
              label: 'PNR',
              value: b.pnr,
              valueSize: 12.5,
            ),
            b.status == BookingStatus.cancelled
                ? Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Text(
                        'Refunded',
                        style: TextStyle(
                          fontSize: 11,
                          color: AppColors.green,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        money(b.refundAmount),
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w900,
                          color: AppColors.green,
                        ),
                      ),
                    ],
                  )
                : Text(
                    money(b.total),
                    style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w900,
                      color: AppColors.green,
                    ),
                  ),
          ]),
          if (b.status != BookingStatus.cancelled) ...[
            const SizedBox(height: 12),
            if (b.status == BookingStatus.upcoming)
              Row(
                children: [
                  Expanded(
                    child: OutlineBtn(
                      label: 'View Ticket',
                      icon: Icons.visibility_outlined,
                      height: 36,
                      fontSize: 11.5,
                      onTap: () => openTicket(context, b),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: OutlineBtn(
                      label: 'Track Bus',
                      icon: Icons.location_on_outlined,
                      height: 36,
                      fontSize: 11.5,
                      onTap: () => showComingSoon(context, 'Live bus tracking'),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: OutlineBtn(
                      label: 'Cancel',
                      icon: Icons.cancel_outlined,
                      color: AppColors.red,
                      height: 36,
                      fontSize: 11.5,
                      onTap: b.canCancel
                          ? () => _cancel(b)
                          : () => ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text(
                                  'Cancellation window has closed for this trip. Please contact support.',
                                ),
                              ),
                            ),
                    ),
                  ),
                ],
              )
            else
              Row(
                children: [
                  Expanded(
                    child: OutlineBtn(
                      label: 'View Ticket',
                      icon: Icons.visibility_outlined,
                      height: 38,
                      fontSize: 13,
                      onTap: () => openTicket(context, b),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlineBtn(
                      label: 'Download PDF',
                      icon: Icons.download_rounded,
                      height: 38,
                      fontSize: 13,
                      onTap: () async {
                        final full = await fullBooking(context, b);
                        if (full != null && context.mounted) {
                          await downloadTicketPdf(context, full);
                        }
                      },
                    ),
                  ),
                ],
              ),
          ],
        ],
      ),
    );
  }

  Widget _message(IconData icon, String text, {bool retry = false}) {
    return AppCard(
      child: Column(
        children: [
          Icon(icon, size: 40, color: AppColors.textGrey),
          const SizedBox(height: 8),
          Text(text, textAlign: TextAlign.center),
          if (retry)
            TextButton.icon(
              onPressed: _load,
              icon: const Icon(Icons.refresh),
              label: const Text('Try again'),
            ),
        ],
      ),
    );
  }
}
