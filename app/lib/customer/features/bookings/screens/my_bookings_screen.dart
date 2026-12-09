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
import '../../../../l10n/l10n.dart';

class MyBookingsScreen extends StatefulWidget {
  final bool inShell;
  const MyBookingsScreen({super.key, this.inShell = false});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends State<MyBookingsScreen> {
  static const _views = ['all', 'upcoming', 'completed', 'cancelled'];
  List<String> get _labels => [
    context.l10n.all,
    context.l10n.statusUpcoming,
    context.l10n.statusCompleted,
    context.l10n.statusCancelled,
  ];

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
      title: context.l10n.navMyBookings,
      subtitle: context.l10n.myBookingsSubtitle,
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
                      color: active ? AppColors.primary : AppColors.surface,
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
            label: Text(context.l10n.viewFullHistory),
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
                ? context.l10n.noBookingsYetLong
                : context.l10n.noBookingsInTab(_labels[_tab].toLowerCase()),
            book: true,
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
                      child: Text(context.l10n.loadMore),
                    ),
            ),
        ],
      ],
    );
  }

  Widget _bookingCard(BuildContext context, Booking b) {
    return AppCard(
      onTap: () => openTicket(context, b),
      padding: const EdgeInsets.all(14),
      child: Column(
        children: [
          OperatorHeader(
            operator: b.operator,
            type: b.type,
            color: b.color,
            trailing: StatusChip(b.status),
          ),
          const SizedBox(height: 12),
          JourneyRow(b),
          const Divider(height: 20),
          InfoStrip([
            InfoItem(
              icon: Icons.event_seat_outlined,
              label: context.l10n.seats,
              value: b.seats,
              valueSize: 13.5,
            ),
            InfoItem(
              icon: Icons.people_outline,
              label: context.l10n.passengers,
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
                      Text(
                        context.l10n.refunded,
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
          if (b.status == BookingStatus.upcoming &&
              b.cancelRequest != null &&
              (b.cancelRequest!.pending || b.cancelRequest!.rejected)) ...[
            const SizedBox(height: 12),
            _requestBanner(b),
          ],
          if (b.status != BookingStatus.cancelled) ...[
            const SizedBox(height: 12),
            if (b.status == BookingStatus.upcoming)
              Row(
                children: [
                  Expanded(
                    child: OutlineBtn(
                      label: context.l10n.viewTicket,
                      icon: Icons.visibility_outlined,
                      height: 36,
                      fontSize: 11.5,
                      onTap: () => openTicket(context, b),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: b.cancelRequest?.pending == true
                        ? OutlineBtn(
                            label: context.l10n.withdrawRequest,
                            icon: Icons.undo_rounded,
                            height: 36,
                            fontSize: 11.5,
                            onTap: () async {
                              if (await withdrawCancelFlow(context, b)) {
                                _load();
                              }
                            },
                          )
                        : OutlineBtn(
                            label: context.l10n.cancel,
                            icon: Icons.cancel_outlined,
                            color: AppColors.red,
                            height: 36,
                            fontSize: 11.5,
                            onTap: b.canCancel
                                ? () => _cancel(b)
                                : () => ScaffoldMessenger.of(context)
                                      .showSnackBar(
                                        SnackBar(
                                          content: Text(
                                            context
                                                .l10n
                                                .cancellationWindowClosed,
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
                      label: context.l10n.viewTicket,
                      icon: Icons.visibility_outlined,
                      height: 38,
                      fontSize: 13,
                      onTap: () => openTicket(context, b),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlineBtn(
                      label: context.l10n.downloadPdf1,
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

  /// Shown on an upcoming ticket with a cancel request: waiting, or not approved.
  Widget _requestBanner(Booking b) {
    final r = b.cancelRequest!;
    final waiting = r.pending;
    final color = waiting ? AppColors.orange : AppColors.red;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: waiting ? AppColors.orangeLight : AppColors.redLight,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.35)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            waiting ? Icons.hourglass_top_rounded : Icons.info_outline_rounded,
            color: color,
            size: 20,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  waiting
                      ? context.l10n.cancelPending
                      : context.l10n.cancelRejectedTitle,
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 13,
                    color: color,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  waiting
                      ? context.l10n.cancelPendingSub
                      : (r.note.isEmpty
                            ? context.l10n.cancelRejectedSub
                            : '${r.note} • ${context.l10n.cancelRejectedSub}'),
                  style: TextStyle(fontSize: 12, color: AppColors.textDark),
                ),
                if (waiting && r.refundEstimate > 0)
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    child: Text(
                      '${context.l10n.refundIfApproved}: ${money(r.refundEstimate)}',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: AppColors.green,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _message(
    IconData icon,
    String text, {
    bool retry = false,
    bool book = false,
  }) {
    return AppCard(
      padding: const EdgeInsets.fromLTRB(18, 24, 18, 18),
      child: Column(
        children: [
          Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(
              color: AppColors.tint,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 34, color: AppColors.primaryDark),
          ),
          const SizedBox(height: 12),
          Text(
            text,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 14, color: AppColors.textGrey),
          ),
          if (book) ...[
            const SizedBox(height: 16),
            GradientButton(
              label: context.l10n.searchBuses,
              icon: Icons.search_rounded,
              height: 44,
              onTap: () => Navigator.pushNamed(context, '/search'),
            ),
          ],
          if (retry)
            TextButton.icon(
              onPressed: _load,
              icon: const Icon(Icons.refresh),
              label: Text(context.l10n.tryAgain),
            ),
        ],
      ),
    );
  }
}
