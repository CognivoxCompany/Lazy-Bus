import 'dart:async';

import 'package:flutter/material.dart';

import '../../../../core/network/booking_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../widgets/booking_actions.dart';

class BookingHistoryScreen extends StatefulWidget {
  const BookingHistoryScreen({super.key});

  @override
  State<BookingHistoryScreen> createState() => _BookingHistoryScreenState();
}

class _BookingHistoryScreenState extends State<BookingHistoryScreen> {
  final _searchCtrl = TextEditingController();
  Timer? _debounce;
  bool _newest = true;
  final List<Booking> _items = [];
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

  @override
  void dispose() {
    _debounce?.cancel();
    _searchCtrl.dispose();
    super.dispose();
  }

  void _onSearch(String _) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), _load);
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
      final r = await BookingApi.instance.bookings(
        search: _searchCtrl.text,
        sort: _newest ? 'newest' : 'oldest',
        page: more ? _page + 1 : 1,
      );
      if (!mounted || req != _request) return;
      setState(() {
        if (!more) _items.clear();
        _items.addAll(r.items);
        if (_searchCtrl.text.trim().isEmpty) _counts = r.counts;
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

  String _count(String k) => _counts.isEmpty ? '–' : '${_counts[k] ?? 0}';

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: 'Booking History',
      subtitle: 'Your complete travel and booking records',
      headerHeight: 190,
      children: [
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _searchCtrl,
                onChanged: _onSearch,
                decoration: InputDecoration(
                  hintText: 'Search by Booking ID, Route or Operator',
                  prefixIcon: const Icon(Icons.search),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(26),
                    borderSide: const BorderSide(color: AppColors.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(26),
                    borderSide: const BorderSide(color: AppColors.border),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: AppColors.border),
              ),
              child: const Row(
                children: [
                  Icon(Icons.filter_alt_outlined, size: 19),
                  SizedBox(width: 4),
                  Text('Filter', style: TextStyle(fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            StatBox(
              icon: Icons.directions_bus_rounded,
              value: _count('all'),
              label: 'Total Bookings',
              color: AppColors.primary,
              bg: AppColors.tint,
            ),
            StatBox(
              icon: Icons.check_circle,
              value: _count('completed'),
              label: 'Completed',
              color: AppColors.green,
              bg: AppColors.greenLight,
            ),
            StatBox(
              icon: Icons.calendar_today,
              value: _count('upcoming'),
              label: 'Upcoming',
              color: AppColors.primary,
              bg: const Color(0xFFEDF2FD),
            ),
            StatBox(
              icon: Icons.cancel_outlined,
              value: _count('cancelled'),
              label: 'Cancelled',
              color: AppColors.red,
              bg: AppColors.redLight,
            ),
          ],
        ),
        const SizedBox(height: 14),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Expanded(
              child: Text(
                'All Booking History',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
              ),
            ),
            const SizedBox(width: 8),
            InkWell(
              onTap: () {
                setState(() => _newest = !_newest);
                _load();
              },
              child: Text(
                _newest ? '↑↓ Newest First v' : '↑↓ Oldest First v',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        if (_loading)
          const Padding(
            padding: EdgeInsets.all(40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error != null || _items.isEmpty)
          AppCard(
            child: Column(
              children: [
                const Icon(Icons.history, size: 40, color: AppColors.textGrey),
                const SizedBox(height: 8),
                Text(
                  _error ??
                      (_searchCtrl.text.trim().isEmpty
                          ? 'No bookings yet.'
                          : 'No bookings match your search.'),
                  textAlign: TextAlign.center,
                ),
                if (_error != null)
                  TextButton.icon(
                    onPressed: _load,
                    icon: const Icon(Icons.refresh),
                    label: const Text('Try again'),
                  ),
              ],
            ),
          ),
        if (!_loading)
          ..._items.map(
            (b) => AppCard(
              onTap: () => openTicket(context, b),
              child: Column(
                children: [
                  OperatorHeader(
                    operator: b.operator,
                    type: b.type,
                    color: b.color,
                    trailing: StatusChip(
                      b.status,
                      travelledLabel: b.status == BookingStatus.completed,
                    ),
                  ),
                  const SizedBox(height: 10),
                  JourneyRow(b, compact: true),
                  const Divider(height: 18),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Seats: ${b.seats}   ',
                          style: const TextStyle(fontSize: 12.5),
                        ),
                        Text(
                          'Passengers: ${b.passengers}   ',
                          style: const TextStyle(fontSize: 12.5),
                        ),
                        Text(
                          'PNR: ${b.pnr}   ',
                          style: const TextStyle(fontSize: 12.5),
                        ),
                        Text(
                          money(b.total),
                          style: const TextStyle(
                            fontWeight: FontWeight.w900,
                            color: AppColors.green,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        if (_hasMore && !_loading)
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
        AppCard(
          color: AppColors.tint,
          child: const Row(
            children: [
              Icon(Icons.info_outline, color: AppColors.primary),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Booking history shows your past, upcoming and cancelled bookings with payment and refund details.',
                  style: TextStyle(fontSize: 12.5),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
