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
import '../../../../shared/widgets/seat_icons.dart';
import '../../../../l10n/l10n.dart';

class SeatSelectionScreen extends StatefulWidget {
  const SeatSelectionScreen({super.key});

  @override
  State<SeatSelectionScreen> createState() => _SeatSelectionScreenState();
}

class _SeatSelectionScreenState extends State<SeatSelectionScreen> {
  final _draft = BookingDraft.instance;
  final _api = BookingApi.instance;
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
          _deckRow(decks),
          _seatTypes(decks),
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

  static const double _cell = 48; // one seat or berth with its price below
  static const double _seat = 40;
  static const double _label = 16;
  static const double _gap = 10;
  // A berth is as long as two seats, so the rows of both decks line up.
  static const double _berth = 2 * _seat + _label + _gap;

  /// All decks side by side; swipe sideways when they are wider than the phone.
  Widget _deckRow(List<SeatDeck> decks) {
    return LayoutBuilder(
      builder: (context, box) => SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: ConstrainedBox(
          constraints: BoxConstraints(minWidth: box.maxWidth),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (var i = 0; i < decks.length; i++) ...[
                if (i > 0) const SizedBox(width: 10),
                _coach(decks[i], front: i == 0),
              ],
            ],
          ),
        ),
      ),
    );
  }

  /// One deck: seats by row and column with the aisle gap.
  Widget _coach(SeatDeck deck, {required bool front}) {
    const aisle = 24.0;
    return Container(
      width: deck.cols * _cell + aisle + 24,
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.fromLTRB(11, 12, 11, 4),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        children: [
          SizedBox(
            height: 32,
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    _deckName(deck),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (front) const SteeringWheel(),
              ],
            ),
          ),
          const Divider(height: 20),
          for (var r = 1; r <= deck.rows; r++)
            Padding(
              padding: const EdgeInsets.only(bottom: _gap),
              child: Row(
                children: [
                  for (var c = 1; c <= deck.cols; c++) ...[
                    SizedBox(
                      width: _cell,
                      child: switch (deck.at(r, c)) {
                        final seat? => _seatBox(seat),
                        null => null,
                      },
                    ),
                    if (c == deck.aisleAfter && c < deck.cols)
                      const SizedBox(width: aisle),
                  ],
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _seatBox(SeatInfo seat) {
    final l = context.l10n;
    final selected = _selected.contains(seat.seatNo);
    final look = seat.taken
        ? (seat.ladies ? SeatLook.soldFemale : SeatLook.sold)
        : selected
        ? SeatLook.selected
        // Free seat beside a woman: only a woman can book it (server checks).
        : seat.ladies
        ? SeatLook.femaleOnly
        : SeatLook.free;
    final label = seat.taken
        ? l.seatSold
        : rupee(seat.price > 0 ? seat.price : _map!.price);

    return Semantics(
      button: !seat.taken,
      selected: selected,
      label: '${seat.seatNo}, $label',
      excludeSemantics: true,
      child: InkWell(
        key: ValueKey('seat-${seat.seatNo}'),
        onTap: seat.taken ? null : () => _toggleSeat(seat),
        borderRadius: BorderRadius.circular(8),
        child: Column(
          children: [
            SeatIcon(
              look: look,
              sleeper: seat.sleeper,
              width: _seat,
              height: seat.sleeper ? _berth : _seat,
            ),
            SizedBox(
              height: _label,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: selected ? FontWeight.w800 : FontWeight.w500,
                    color: seat.taken
                        ? AppColors.textGrey.withValues(alpha: 0.65)
                        : AppColors.textDark,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// "Know your seat types": what each colour means, for the kinds of seat this bus has.
  Widget _seatTypes(List<SeatDeck> decks) {
    final l = context.l10n;
    final all = decks.expand((d) => d.seats);
    final seater = all.any((s) => !s.sleeper);
    final sleeper = all.any((s) => s.sleeper);
    const head = TextStyle(fontSize: 13, fontWeight: FontWeight.w700);

    Widget row(Widget first, Widget seat, Widget berth) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(
        children: [
          Expanded(child: first),
          if (seater) SizedBox(width: 72, child: Center(child: seat)),
          if (sleeper) SizedBox(width: 72, child: Center(child: berth)),
        ],
      ),
    );
    final looks = {
      l.seatTypeFemaleOnly: SeatLook.femaleOnly,
      l.seatTypeSoldFemale: SeatLook.soldFemale,
      l.seatTypeFree: SeatLook.free,
      l.seatTypeSold: SeatLook.sold,
      l.seatTypeSelected: SeatLook.selected,
    };
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 4, bottom: 12),
          child: Text(
            l.knowSeatTypes,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
          ),
        ),
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
          child: Column(
            children: [
              row(
                Text(l.seatTypeHead, style: head),
                Text(l.busSeater, style: head),
                Text(l.busSleeper, style: head),
              ),
              for (final e in looks.entries) ...[
                const Divider(height: 1),
                row(
                  Text(e.key, style: const TextStyle(fontSize: 13)),
                  SeatIcon(look: e.value, width: 30),
                  SeatIcon(look: e.value, sleeper: true, width: 30),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}
