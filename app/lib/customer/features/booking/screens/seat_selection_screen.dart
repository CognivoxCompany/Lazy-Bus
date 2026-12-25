import 'package:flutter/material.dart';

import '../../../../core/auth/login_gate.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/network/booking_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../shared/widgets/sleeper_berth.dart';
import '../../../../l10n/l10n.dart';

class SeatSelectionScreen extends StatefulWidget {
  const SeatSelectionScreen({super.key});

  @override
  State<SeatSelectionScreen> createState() => _SeatSelectionScreenState();
}

class _SeatSelectionScreenState extends State<SeatSelectionScreen> {
  final _draft = BookingDraft.instance;
  final _api = BookingApi.instance;
  int _deck = 0; // index into _map.decks
  final Set<String> _selected = {};
  SeatMap? _map;
  bool _loading = true;
  bool _busy = false;
  String? _error;

  Bus? get _bus => _draft.bus;
  bool get _live => (_bus?.scheduleId ?? '').isNotEmpty;

  @override
  void initState() {
    super.initState();
    _selected.addAll(_draft.seats);
    _load();
  }

  @override
  void dispose() {
    // Back to the bus list: free the seats for others.
    final b = _bus;
    if (_live && _draft.holdExpiresAt != null && b != null) {
      _draft.holdExpiresAt = null;
      _api.releaseHold(b.scheduleId, b.travelDate).catchError((_) {});
    }
    super.dispose();
  }

  Future<void> _load() async {
    final b = _bus;
    if (b == null || !_live) {
      setState(() {
        _loading = false;
        _error = l10nNow.pickBusFirst;
      });
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final map = await _api.seatMap(
        b.scheduleId,
        b.travelDate,
        boarding: _draft.boardingName,
        dropping: _draft.droppingName,
      );
      if (!mounted) return;
      final status = {
        for (final d in map.decks)
          for (final s in d.seats) s.seatNo: s.status,
      };
      setState(() {
        _map = map;
        _loading = false;
        _deck = _deck.clamp(0, map.decks.isEmpty ? 0 : map.decks.length - 1);
        if (_selected.isEmpty) _selected.addAll(map.myHold);
        // Drop seats someone else took meanwhile.
        _selected.removeWhere((no) {
          final st = status[no];
          return st == null || st == 'booked' || st == 'held';
        });
        _draft.convenienceFee = map.convenienceFee;
        _draft.maxSeatsPerBooking = map.maxSeatsPerBooking;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = '$e';
      });
    }
  }

  void _toast(String msg) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg)));

  void _toggleSeat(SeatInfo seat) {
    if (seat.taken) return;
    final id = seat.seatNo;
    setState(() {
      if (_selected.contains(id)) {
        _selected.remove(id);
      } else {
        final max = _map?.maxSeatsPerBooking ?? _draft.maxSeatsPerBooking;
        if (_selected.length >= max) {
          _toast(context.l10n.maxSeatsSelected('$max'));
          return;
        }
        _selected.add(id);
      }
    });
  }

  List<String> get _sortedSeats => _selected.toList()..sort(_seatOrder);

  static int _seatOrder(String a, String b) {
    final x = int.tryParse(a), y = int.tryParse(b);
    if (x != null && y != null) return x.compareTo(y);
    return a.compareTo(b);
  }

  Future<void> _continue() async {
    if (_busy) return;
    if (_selected.isEmpty) {
      _toast(context.l10n.selectAtLeastOneSeat);
      return;
    }
    final b = _bus;
    if (b == null || !_live) return;
    // Guests log in here; after login the booking carries on from this step.
    if (!await LoginGate.ensure(context, context.l10n.loginToBook) || !mounted)
      return;
    setState(() => _busy = true);
    try {
      final seats = _sortedSeats;
      final expires = await _api.holdSeats(
        b.scheduleId,
        b.travelDate,
        seats,
        boarding: _draft.boardingName,
        dropping: _draft.droppingName,
      );
      if (!mounted) return;
      final changed = seats.join() != _draft.seats.join();
      _draft.seats = seats;
      _draft.passengerCount = seats.length;
      _draft.holdExpiresAt = expires;
      if (changed) _draft.quote = null;
      setState(() => _busy = false);
      Navigator.pushNamed(context, '/boarding');
    } catch (e) {
      if (!mounted) return;
      setState(() => _busy = false);
      _toast('$e');
      if (e is ApiException && e.status == 409) _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final bus = _bus ?? DummyData.buses.first;
    final seats = _sortedSeats;
    // Each seat at its own fare (a sleeper berth may cost more).
    final total = seats.fold<int>(
      0,
      (sum, s) => sum + (_map?.priceOf(s) ?? _draft.fareOf(s)),
    );
    final decks = _map?.decks ?? const <SeatDeck>[];

    return HeaderScaffold(
      title: context.l10n.selectSeats,
      subtitle: '${bus.operator} • ${bus.type}',
      headerHeight: 175,
      bottomBar: BottomPriceBar(
        amount: rupee(total),
        labelOnTop: true,
        label: context.l10n.totalFareSeats(seats.length),
        middle: Text(
          seats.isEmpty
              ? context.l10n.noSeatsSelected
              : context.l10n.seatsList(seats.join(', ')),
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
        ),
        buttonText: _busy ? context.l10n.holding : context.l10n.continueBtn,
        onTap: _continue,
      ),
      children: [
        // Legend card
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _legend(
                  context.l10n.seatAvailable,
                  AppColors.surface,
                  AppColors.border,
                ),
                const SizedBox(width: 10),
                _legend(
                  context.l10n.seatSelected,
                  AppColors.orange,
                  AppColors.orange,
                ),
                const SizedBox(width: 10),
                _legend(
                  context.l10n.seatBooked,
                  AppColors.seatLegendBooked,
                  AppColors.seatLegendBooked,
                ),
                const SizedBox(width: 10),
                _legend(
                  context.l10n.seatLadies,
                  AppColors.seatLadies,
                  const Color(0xFFE91E63),
                ),
              ],
            ),
          ),
        ),
        if (_loading)
          const Padding(
            padding: EdgeInsets.all(40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error != null || decks.isEmpty)
          AppCard(
            child: Column(
              children: [
                Icon(
                  Icons.event_seat_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                const SizedBox(height: 8),
                Text(
                  _error ?? context.l10n.seatLayoutUnavailable,
                  textAlign: TextAlign.center,
                ),
                if (_live) ...[
                  const SizedBox(height: 10),
                  TextButton.icon(
                    onPressed: _load,
                    icon: const Icon(Icons.refresh),
                    label: Text(context.l10n.tryAgain),
                  ),
                ],
              ],
            ),
          )
        else ...[
          // Deck tabs (sleeper buses have two decks)
          if (decks.length > 1)
            Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: AppColors.tint,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Row(
                children: [
                  for (var i = 0; i < decks.length; i++)
                    _deckTab(
                      _map?.sleeperPrice == null
                          ? _deckName(decks[i])
                          : '${_deckName(decks[i])} • ${rupee(decks[i].seats.isNotEmpty ? decks[i].seats.first.price : _map!.price)}',
                      i,
                    ),
                ],
              ),
            ),
          _coach(decks[_deck]),
        ],
      ],
    );
  }

  /// On a Seater + Sleeper bus the upper deck is all berths, so it is called
  /// "Sleeper". A full sleeper bus has berths on both decks and keeps the names.
  String _deckName(SeatDeck deck) =>
      _map?.sleeperPrice != null && deck.name == 'upper'
      ? context.l10n.busSleeper
      : deck.label;

  /// Bus coach layout: seats by row and column with the aisle gap.
  Widget _coach(SeatDeck deck) {
    return AppCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                _deckName(deck),
                style: TextStyle(
                  fontSize: 12,
                  color: AppColors.textGrey,
                  fontWeight: FontWeight.w700,
                ),
              ),
              Row(
                children: [
                  Text(
                    context.l10n.front,
                    style: TextStyle(
                      fontSize: 12,
                      color: AppColors.textGrey,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(width: 8),
                  // Driver's seat marker (front of the bus).
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: AppColors.tint,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(
                      Icons.airline_seat_recline_normal_rounded,
                      size: 20,
                      color: AppColors.primaryDark,
                    ),
                  ),
                ],
              ),
            ],
          ),
          const Divider(height: 20),
          ...List.generate(deck.rows, (r) {
            final cells = <Widget>[];
            for (var c = 1; c <= deck.cols; c++) {
              final seat = deck.at(r + 1, c);
              cells.add(
                Expanded(
                  child: seat == null ? const SizedBox() : _seatBox(seat),
                ),
              );
              if (c < deck.cols) {
                cells.add(SizedBox(width: c == deck.aisleAfter ? 34 : 10));
              }
            }
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Row(children: cells),
            );
          }),
        ],
      ),
    );
  }

  Widget _deckTab(String label, int i) {
    final active = _deck == i;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _deck = i),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
          decoration: BoxDecoration(
            color: active ? AppColors.primary : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
          ),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              style: TextStyle(
                color: active ? Colors.white : AppColors.primaryDark,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _seatBox(SeatInfo seat) {
    final isSelected = _selected.contains(seat.seatNo);
    final isBooked = seat.taken;
    final isLadies = seat.ladies;

    Color bg = AppColors.surface;
    Color border = AppColors.border;
    Color textColor = AppColors.textDark;

    if (isBooked && isLadies) {
      bg = AppColors.seatLadies;
      border = AppColors.seatLadiesBorder;
      textColor = AppColors.seatLadiesText;
    } else if (isBooked) {
      bg = AppColors.seatBooked;
      border = AppColors.seatBookedBorder;
      textColor = AppColors.textGrey;
    } else if (isSelected) {
      bg = AppColors.orange;
      border = AppColors.orange;
      textColor = Colors.white;
    } else if (isLadies) {
      // Free seat beside a woman: only a woman can book it (server checks).
      border = AppColors.seatLadiesBorder;
      textColor = AppColors.seatLadiesText;
    }

    final mark = isBooked && !isLadies
        ? Icon(Icons.close_rounded, size: 16, color: AppColors.textGrey)
        : Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                seat.seatNo,
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 13,
                  color: textColor,
                ),
              ),
              if (isLadies)
                Icon(Icons.woman_rounded, size: 13, color: textColor),
            ],
          );

    if (seat.sleeper) {
      return InkWell(
        onTap: () => _toggleSeat(seat),
        borderRadius: BorderRadius.circular(12),
        child: SleeperBerth(
          color: bg,
          border: isSelected ? const Color(0xFFE56F00) : border,
          accent: isSelected
              ? Colors.white.withValues(alpha: 0.35)
              : isBooked
              ? border.withValues(alpha: 0.45)
              : isLadies
              ? AppColors.seatLadies
              : AppColors.tint,
          selected: isSelected,
          child: mark,
        ),
      );
    }

    return InkWell(
      onTap: () => _toggleSeat(seat),
      borderRadius: BorderRadius.circular(10),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        height: 46,
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: border, width: 1.5),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: AppColors.orange.withValues(alpha: 0.35),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ]
              : null,
        ),
        child: Column(
          children: [
            // Headrest bar so the box reads as a seat.
            Container(
              margin: const EdgeInsets.only(top: 4),
              width: 18,
              height: 3,
              decoration: BoxDecoration(
                color: isSelected
                    ? Colors.white.withValues(alpha: 0.8)
                    : border,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            Expanded(child: Center(child: mark)),
          ],
        ),
      ),
    );
  }

  Widget _legend(String label, Color bg, Color border) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 14,
          height: 14,
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: border, width: 1.4),
          ),
        ),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 11.5)),
      ],
    );
  }
}
